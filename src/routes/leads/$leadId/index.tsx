import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { isAxiosError } from 'axios'
import { ArrowLeft, RotateCcw } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { toast } from 'sonner'

import { LEAD_QUERY_KEYS, getLeadOwnersQuery, getLeadQuery } from '@/api/lead/query'
import type { DuplicateLeadResponse, LeadToday } from '@/api/lead/schema'
import { leadService } from '@/api/lead/service'
import { PageEmpty } from '@/components/common/page-empty'
import { ILeads } from '@/components/ds'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { getErrorMessage } from '@/helpers/error'
import { useProjectId } from '@/hooks/use-project-id'
import { cn } from '@/lib/utils'
import { useAuth } from '@/providers/auth'

import { AskedCard, ContactCard, HistoryCard, StandingNote } from '../-components/lead-panels'
import { STATUS_META, formatDay, formatNext, isOpenStatus } from '../-components/lead-format'
import { LogContactCard } from '../-components/log-contact-card'
import { CustomerChoiceCard } from '../-components/customer-choice-card'
import { PipelineCard } from '../-components/pipeline-card'
import { RetryButton } from '../-components/retry-button'

const UNASSIGNED = 'none'

/** The next lead on the cached Today list, for "Save & next call". */
const useNextOnToday = (leadId: number, projectId: number | null) => {
  const queryClient = useQueryClient()
  const today = queryClient.getQueryData<LeadToday>(LEAD_QUERY_KEYS.today(projectId))
  const rest = today?.remaining.filter(l => l.id !== leadId) ?? []
  return rest[0]?.id ?? null
}

function LeadPage() {
  const { leadId: raw } = Route.useParams()
  const leadId = Number(raw)
  const [projectId] = useProjectId()
  const { user } = useAuth()
  const isAdmin = user?.leads_admin === true
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const {
    data: lead,
    isLoading,
    error,
    refetch,
    isFetching
  } = useQuery({
    ...getLeadQuery(leadId, projectId),
    enabled: Number.isFinite(leadId)
  })
  const { data: owners = [] } = useQuery({ ...getLeadOwnersQuery(projectId), enabled: isAdmin })

  // Won, Lost and Reopen swap the card that held focus for another one:
  // move focus to the new card instead of dropping it to the page top.
  const isOpen = lead ? isOpenStatus(lead.status) : null
  const actionArea = useRef<HTMLDivElement>(null)
  const wasOpen = useRef(isOpen)
  useEffect(() => {
    if (wasOpen.current !== null && isOpen !== null && wasOpen.current !== isOpen) {
      if (document.activeElement === document.body) actionArea.current?.focus()
    }
    wasOpen.current = isOpen
  }, [isOpen])
  const nextLeadId = useNextOnToday(leadId, projectId)

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: LEAD_QUERY_KEYS.all() })
  }
  const reassign = useMutation({
    mutationFn: (ownerId: number | null) => leadService.reassign([leadId], ownerId, projectId),
    onSuccess: async () => {
      toast.success('Lead reassigned')
      await refresh()
    },
    onError: e => toast.error(getErrorMessage(e))
  })
  const reopen = useMutation({
    mutationFn: () => leadService.reopen(leadId, projectId),
    onSuccess: async saved => {
      queryClient.setQueryData(LEAD_QUERY_KEYS.detail(leadId, projectId), saved)
      toast.success('Lead reopened')
      await refresh()
    },
    onError: e => {
      if (isAxiosError(e) && e.response?.status === 409) {
        const dup = (e.response.data as DuplicateLeadResponse).lead
        toast.error(`This person already has an open lead${dup.owner ? ` with ${dup.owner}` : ''}.`)
        return
      }
      toast.error(getErrorMessage(e))
    }
  })

  const header = (
    <header className='flex min-h-12 shrink-0 items-center gap-2.5 border-b border-border px-3.5 py-1.5 @2xl:px-6'>
      <SidebarTrigger className='-ms-1' />
      <Button size='icon-sm' variant='ghost' aria-label='Back to leads' asChild>
        <Link to='/leads'>
          <ArrowLeft />
        </Link>
      </Button>
      <h1 className='line-clamp-2 min-w-0 text-[14px] font-semibold tracking-[-0.01em] wrap-break-word'>
        {lead?.display_name ?? 'Lead'}
      </h1>
      {lead && (
        <span
          className={cn(
            'shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium',
            STATUS_META[lead.status].chip
          )}
        >
          {STATUS_META[lead.status].label}
        </span>
      )}
    </header>
  )

  if (user && !user.leads_enabled) {
    return (
      <div className='flex h-full flex-col'>
        {header}
        <PageEmpty
          icon={ILeads}
          title='Leads are not available'
          description="Leads aren't switched on for this project. Contact your administrator."
        />
      </div>
    )
  }
  if (isLoading) {
    return (
      <div className='flex h-full flex-col'>
        {header}
        <div className='mx-auto w-full max-w-4xl p-4'>
          <Skeleton className='h-64 w-full rounded-lg' />
        </div>
      </div>
    )
  }
  if (!lead) {
    const notFound = isAxiosError(error) && error.response?.status === 404
    return (
      <div className='flex h-full flex-col'>
        {header}
        <div role='alert'>
          <PageEmpty
            icon={ILeads}
            title={
              notFound || !Number.isFinite(leadId) ? 'Lead not found' : "Couldn't load the lead"
            }
            description={
              notFound ? 'It may belong to another rep.' : 'Check your connection, then try again.'
            }
            action={notFound ? undefined : <RetryButton onRetry={refetch} busy={isFetching} />}
          />
        </div>
      </div>
    )
  }

  const open = isOpenStatus(lead.status)

  return (
    <div className='@container flex h-full flex-col overflow-hidden'>
      {header}
      <div className='min-h-0 flex-1 overflow-auto px-3.5 py-4 @2xl:px-6'>
        <div className='mx-auto flex max-w-4xl flex-col gap-3'>
          <div className='flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-text-secondary'>
            <span>{lead.source_label}</span>
            <span>Came in {formatDay(lead.created_at)}</span>
            {lead.pooled && !lead.owner && <span>Waiting for a rep to clock in</span>}
            {open ? (
              <span>Next: {formatNext(lead)}</span>
            ) : (
              <span>
                {lead.closed_at ? `Closed ${formatDay(lead.closed_at)}` : 'Closed'}
                {lead.lost_reason ? ` · ${lead.lost_reason}` : ''}
              </span>
            )}
            <div className='ms-auto flex items-center gap-2'>
              {isAdmin ? (
                <Select
                  value={lead.owner ? String(lead.owner.id) : UNASSIGNED}
                  disabled={reassign.isPending}
                  onValueChange={v => reassign.mutate(v === UNASSIGNED ? null : Number(v))}
                >
                  <SelectTrigger size='sm' className='w-48' aria-label='Owner'>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={UNASSIGNED}>Unassigned</SelectItem>
                    {lead.owner && !owners.some(o => o.id === lead.owner?.id) && (
                      <SelectItem value={String(lead.owner.id)}>{lead.owner.name}</SelectItem>
                    )}
                    {owners.map(o => (
                      <SelectItem key={o.id} value={String(o.id)}>
                        {o.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <span>{lead.owner ? `Owner: ${lead.owner.name}` : 'Unassigned'}</span>
              )}
            </div>
          </div>

          <div className='grid gap-3 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]'>
            <div className='flex min-w-0 flex-col gap-3'>
              <div ref={actionArea} tabIndex={-1} className='outline-none'>
                {open ? (
                  <LogContactCard
                    key={lead.id}
                    lead={lead}
                    projectId={projectId}
                    nextLeadId={nextLeadId}
                    onNext={id =>
                      navigate({ to: '/leads/$leadId', params: { leadId: String(id) } })
                    }
                  />
                ) : (
                  <section className='flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-4'>
                    <p className='text-[13px]'>
                      Closed as <b>{STATUS_META[lead.status].label}</b>. Reopen it if they come
                      back.
                    </p>
                    <Button
                      size='sm'
                      variant='outline'
                      disabled={reopen.isPending}
                      onClick={() => reopen.mutate()}
                    >
                      <RotateCcw />
                      Reopen
                    </Button>
                  </section>
                )}
              </div>
              <HistoryCard lead={lead} />
            </div>
            <div className='flex min-w-0 flex-col gap-3'>
              <CustomerChoiceCard lead={lead} projectId={projectId} />
              <PipelineCard lead={lead} projectId={projectId} />
              <ContactCard lead={lead} projectId={projectId} />
              <StandingNote lead={lead} projectId={projectId} />
              <AskedCard lead={lead} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export const Route = createFileRoute('/leads/$leadId/')({
  component: LeadPage,
  head: () => ({
    meta: [{ title: 'Lead' }]
  })
})
