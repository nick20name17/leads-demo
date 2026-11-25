import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Search } from 'lucide-react'
import { useDeferredValue, useState } from 'react'

import { getLeadDirectoryQuery } from '@/api/lead/query'
import { PageEmpty } from '@/components/common/page-empty'
import { ILeads } from '@/components/ds'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'

import { RetryButton } from './retry-button'

/**
 * Who has this customer? (#2042) Every lead and every EBMS customer, by name,
 * phone or address: name, address and rep only. A rep can open only their
 * own leads; another rep's row says whose customer it is, so the call can be
 * transferred.
 */
export const DirectoryView = ({ projectId }: { projectId: number | null }) => {
  const [search, setSearch] = useState('')
  const q = useDeferredValue(search.trim())
  const { data, isFetching, isError, refetch, isPlaceholderData } = useQuery({
    ...getLeadDirectoryQuery(q, projectId),
    placeholderData: keepPreviousData
  })
  const short = q.length < 2

  return (
    <div className='flex flex-col gap-3 pt-4 pb-10'>
      <div>
        <div className='relative'>
          <Search className='pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-text-tertiary' />
          <Input
            type='search'
            value={search}
            autoFocus
            placeholder='Name, phone or email'
            aria-label='Search every customer and lead'
            className='ps-8'
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <p className='mt-1.5 text-[12px] text-text-tertiary'>
          Searches every lead and EBMS customer, whoever's they are. Before you take on a caller,
          check they aren't another rep's customer.
        </p>
      </div>

      {short ? null : isError ? (
        <div role='alert'>
          <PageEmpty
            compact
            icon={ILeads}
            title="Couldn't search"
            description='Check your connection, then try again.'
            action={<RetryButton onRetry={refetch} busy={isFetching} />}
          />
        </div>
      ) : !data ? (
        <Skeleton className='h-32 w-full rounded-lg' />
      ) : data.length === 0 ? (
        <PageEmpty
          compact
          icon={ILeads}
          title='Nobody found'
          description='No lead or EBMS customer matches. A new caller is yours to take.'
        />
      ) : (
        <ul
          aria-label='Customers and leads'
          aria-busy={isPlaceholderData}
          className='overflow-hidden rounded-lg border border-border'
        >
          {data.map(row => {
            const body = (
              <>
                <div className='min-w-0 flex-1'>
                  <div className='truncate text-[13px] font-medium' title={row.name}>
                    {row.name}
                  </div>
                  <div className='truncate text-[12px] text-text-tertiary' title={row.address}>
                    {row.address || 'No address'}
                  </div>
                </div>
                <div className='shrink-0 text-end text-[12px]'>
                  <div className={row.rep ? 'font-medium' : 'text-text-tertiary'}>
                    {row.rep || 'No rep'}
                  </div>
                  <div className='text-text-tertiary'>
                    {row.open
                      ? 'Open lead'
                      : row.key.startsWith('lead-')
                        ? 'Closed lead'
                        : 'EBMS customer'}
                  </div>
                </div>
              </>
            )
            return (
              <li key={row.key} className='border-b border-border last:border-b-0'>
                {row.lead_id ? (
                  <Link
                    to='/leads/$leadId'
                    params={{ leadId: String(row.lead_id) }}
                    className='flex items-center gap-3 px-3.5 py-2.5 hover:bg-bg-hover'
                  >
                    {body}
                  </Link>
                ) : (
                  <div className='flex items-center gap-3 px-3.5 py-2.5'>{body}</div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
