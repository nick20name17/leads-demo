import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useDeferredValue, useRef, useState } from 'react'
import { toast } from 'sonner'

import { LEAD_QUERY_KEYS, getLeadOwnersQuery, getLeadsQuery } from '@/api/lead/query'
import type { LeadListParams } from '@/api/lead/schema'
import { leadService } from '@/api/lead/service'
import { PageEmpty } from '@/components/common/page-empty'
import { ILeads } from '@/components/ds'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { getErrorMessage } from '@/helpers/error'
import { cn } from '@/lib/utils'

import { LeadRowItem } from './lead-row'
import { RetryButton } from './retry-button'

const PAGE_SIZE = 50

const STATUS_FILTERS: { value: NonNullable<LeadListParams['status']>; label: string }[] = [
  { value: 'open', label: 'Open' },
  { value: 'new', label: 'New' },
  { value: 'working', label: 'Contact made' },
  { value: 'quoted', label: 'Proposal sent' },
  { value: 'deciding', label: 'Negotiations' },
  { value: 'waiting', label: 'Waiting' },
  { value: 'won', label: 'Sold' },
  { value: 'lost', label: 'Lost' },
  { value: 'all', label: 'All' }
]

/**
 * My leads (a rep's own) or All leads (a lead admin: everyone's, with an
 * owner filter and bulk reassign, L-07). Soonest next contact first.
 */
export const LeadsList = ({
  projectId,
  scope,
  isAdmin
}: {
  projectId: number | null
  scope: 'mine' | 'all'
  isAdmin: boolean
}) => {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<NonNullable<LeadListParams['status']>>('open')
  const [owner, setOwner] = useState<string>('any')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [assignTo, setAssignTo] = useState<string>('')
  const q = useDeferredValue(search.trim())

  const canBulk = isAdmin && scope === 'all'
  const filters: LeadListParams = {
    status,
    page,
    limit: PAGE_SIZE,
    ...(scope === 'mine' ? { scope: 'mine' } : {}),
    ...(q ? { q } : {}),
    ...(scope === 'all' && owner !== 'any'
      ? { owner: owner === 'none' ? 'none' : Number(owner) }
      : {})
  }
  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    ...getLeadsQuery(projectId, filters),
    placeholderData: keepPreviousData
  })
  const { data: owners = [] } = useQuery({ ...getLeadOwnersQuery(projectId), enabled: canBulk })

  const searchInput = useRef<HTMLInputElement>(null)
  const reassign = useMutation({
    mutationFn: () =>
      leadService.reassign([...selected], assignTo === 'none' ? null : Number(assignTo), projectId),
    onSuccess: async ({ moved }) => {
      toast.success(`${moved} lead${moved === 1 ? '' : 's'} reassigned`)
      setSelected(new Set())
      setAssignTo('')
      // The bulk bar (and the button just pressed) goes away.
      searchInput.current?.focus()
      await queryClient.invalidateQueries({ queryKey: LEAD_QUERY_KEYS.all() })
    },
    onError: error => toast.error(getErrorMessage(error))
  })

  const leads = data?.results ?? []
  const pages = data ? Math.max(1, Math.ceil(data.count / PAGE_SIZE)) : 1
  const resetPage = () => {
    setPage(1)
    setSelected(new Set())
  }
  const toggle = (id: number) =>
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  const allOnPage = leads.length > 0 && leads.every(l => selected.has(l.id))

  return (
    <div className='flex flex-col gap-3 pt-4 pb-8'>
      <div className='flex flex-wrap items-center gap-2'>
        <div className='relative w-full sm:w-64'>
          <Search className='pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-text-tertiary' />
          <Input
            ref={searchInput}
            value={search}
            placeholder='Name, phone, email, town'
            aria-label='Search leads'
            className='pl-8'
            onChange={e => {
              setSearch(e.target.value)
              resetPage()
            }}
          />
        </div>
        <div className='flex flex-wrap items-center gap-1'>
          {STATUS_FILTERS.map(f => (
            <button
              key={f.value}
              type='button'
              aria-pressed={status === f.value}
              className={cn(
                'flex h-8 items-center rounded-md px-2.5 text-[12.5px] font-medium transition-[color,background-color,border-color,scale] duration-80 active:scale-96 sm:h-7',
                status === f.value
                  ? 'bg-bg-active text-foreground'
                  : 'text-text-tertiary hover:bg-bg-hover hover:text-foreground'
              )}
              onClick={() => {
                setStatus(f.value)
                resetPage()
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
        {scope === 'all' && (
          <Select
            value={owner}
            onValueChange={value => {
              setOwner(value)
              resetPage()
            }}
          >
            <SelectTrigger size='sm' className='w-44' aria-label='Owner'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='any'>Everyone</SelectItem>
              <SelectItem value='none'>Unassigned</SelectItem>
              {owners.map(o => (
                <SelectItem key={o.id} value={String(o.id)}>
                  {o.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        {data && (
          <span role='status' className='ms-auto text-[12px] text-text-tertiary tabular-nums'>
            {data.count} lead{data.count === 1 ? '' : 's'}
          </span>
        )}
      </div>

      {canBulk && selected.size > 0 && (
        <div className='flex flex-wrap items-center gap-2 rounded-lg border border-border bg-bg-hover px-3 py-2 text-[13px]'>
          <span className='font-medium tabular-nums'>{selected.size} selected</span>
          <Select value={assignTo} onValueChange={setAssignTo}>
            <SelectTrigger size='sm' className='w-44' aria-label='Reassign to'>
              <SelectValue placeholder='Reassign to…' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='none'>Unassigned</SelectItem>
              {owners.map(o => (
                <SelectItem key={o.id} value={String(o.id)}>
                  {o.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            size='sm'
            disabled={!assignTo || reassign.isPending}
            onClick={() => reassign.mutate()}
          >
            Reassign
          </Button>
          <Button size='sm' variant='ghost' onClick={() => setSelected(new Set())}>
            Clear selection
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className='flex flex-col gap-2'>
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className='h-12 w-full rounded-lg' />
          ))}
        </div>
      ) : isError ? (
        <div role='alert'>
          <PageEmpty
            compact
            icon={ILeads}
            title="Couldn't load the leads"
            description='Check your connection, then try again.'
            action={<RetryButton onRetry={refetch} busy={isFetching} />}
          />
        </div>
      ) : leads.length === 0 ? (
        <PageEmpty
          compact
          icon={ILeads}
          title={q || status !== 'open' || owner !== 'any' ? 'No leads match' : 'No open leads'}
          description={
            q || status !== 'open' || owner !== 'any'
              ? 'Try another search or filter.'
              : 'Leads you type in or take over show here.'
          }
        />
      ) : (
        <div className='overflow-hidden rounded-lg border border-border'>
          {canBulk && (
            <label className='flex items-center gap-2 border-b border-border px-3.5 py-2 text-[12px] text-text-tertiary @2xl:px-4'>
              <Checkbox
                checked={allOnPage}
                onCheckedChange={() =>
                  setSelected(prev => {
                    const next = new Set(prev)
                    for (const l of leads) {
                      if (allOnPage) next.delete(l.id)
                      else next.add(l.id)
                    }
                    return next
                  })
                }
              />
              Select all on this page
            </label>
          )}
          {leads.map(lead => (
            <LeadRowItem
              key={lead.id}
              lead={lead}
              mode='list'
              showOwner={scope === 'all'}
              leading={
                canBulk ? (
                  <Checkbox
                    checked={selected.has(lead.id)}
                    aria-label={`Select ${lead.display_name}`}
                    onCheckedChange={() => toggle(lead.id)}
                  />
                ) : undefined
              }
            />
          ))}
        </div>
      )}

      {pages > 1 && (
        <div className='flex items-center justify-end gap-2 text-[12.5px] text-text-tertiary tabular-nums'>
          <Button
            size='sm'
            variant='outline'
            disabled={page <= 1}
            onClick={() => setPage(p => p - 1)}
          >
            Previous
          </Button>
          Page {page} of {pages}
          <Button
            size='sm'
            variant='outline'
            disabled={page >= pages}
            onClick={() => setPage(p => p + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  )
}
