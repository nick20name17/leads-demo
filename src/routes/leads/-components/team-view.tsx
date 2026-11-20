import { useQuery } from '@tanstack/react-query'

import { getLeadTeamQuery } from '@/api/lead/query'
import { PageEmpty } from '@/components/common/page-empty'
import { ILeads } from '@/components/ds'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

const COLUMNS = [
  { key: 'open', label: 'Open' },
  { key: 'new', label: 'New' },
  { key: 'overdue', label: 'Overdue', red: true },
  { key: 'due_today', label: 'Due today' },
  { key: 'no_next', label: 'No next date' },
  { key: 'done_today', label: 'Done today' }
] as const

/** The manager's view: each rep's open, overdue and due leads (Example 5). */
export const TeamView = ({ projectId }: { projectId: number | null }) => {
  const { data, isLoading, isError } = useQuery(getLeadTeamQuery(projectId))
  if (isLoading) return <Skeleton className='mt-4 h-40 w-full rounded-lg' />
  if (isError || !data) {
    return (
      <PageEmpty
        compact
        icon={ILeads}
        title="Couldn't load the team"
        description='Try again in a minute.'
      />
    )
  }
  if (!data.length) {
    return (
      <PageEmpty
        compact
        icon={ILeads}
        title='No open leads'
        description='Nobody has an open lead yet.'
      />
    )
  }
  return (
    <div className='mt-4 overflow-x-auto rounded-lg border border-border'>
      <table className='w-full text-[13px]'>
        <thead>
          <tr className='border-b border-border text-left text-[12px] text-text-tertiary'>
            <th className='px-3.5 py-2 font-medium'>Rep</th>
            {COLUMNS.map(c => (
              <th key={c.key} className='px-3 py-2 text-right font-medium whitespace-nowrap'>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map(row => (
            <tr key={row.owner?.id ?? 'none'} className='border-b border-border last:border-b-0'>
              <td className={cn('px-3.5 py-2 font-medium', !row.owner && 'text-text-tertiary')}>
                {row.owner?.name ?? 'Unassigned'}
              </td>
              {COLUMNS.map(c => (
                <td
                  key={c.key}
                  className={cn(
                    'px-3 py-2 text-right tabular-nums',
                    'red' in c &&
                      c.red &&
                      row[c.key] > 0 &&
                      'font-semibold text-red-600 dark:text-red-400',
                    row[c.key] === 0 && 'text-text-quaternary'
                  )}
                >
                  {row[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
