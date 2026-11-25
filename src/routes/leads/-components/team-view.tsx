import { useQuery } from '@tanstack/react-query'

import { getLeadTeamQuery } from '@/api/lead/query'
import { PageEmpty } from '@/components/common/page-empty'
import { ILeads } from '@/components/ds'
import { Skeleton } from '@/components/ui/skeleton'
import type { LeadTeamRow } from '@/api/lead/schema'
import { cn } from '@/lib/utils'

import { STATUS_META, formatMoney } from './lead-format'
import { RetryButton } from './retry-button'

const COLUMNS = [
  { key: 'open', label: 'Open' },
  { key: 'new', label: 'New' },
  { key: 'overdue', label: 'Overdue', red: true },
  { key: 'due_today', label: 'Due today' },
  { key: 'no_next', label: 'No next date' },
  { key: 'done_today', label: 'Done today' }
] as const

const PIPELINE = ['new', 'working', 'quoted', 'deciding', 'waiting', 'won'] as const

const stageOf = (row: LeadTeamRow, key: (typeof PIPELINE)[number]) =>
  row.stages?.[key] ?? { count: 0, value: '0' }

const STAGE_LABEL = (key: (typeof PIPELINE)[number]) =>
  key === 'won' ? 'Sold, 30 days' : STATUS_META[key].label

/** Each rep's pipeline: how many leads at each stage and what they're worth. */
const PipelineTable = ({ data }: { data: LeadTeamRow[] }) => {
  const total = (key: (typeof PIPELINE)[number]) =>
    data.reduce(
      (sum, row) => {
        const s = stageOf(row, key)
        return { count: sum.count + s.count, value: sum.value + Number(s.value) }
      },
      { count: 0, value: 0 }
    )
  const Cell = ({ count, value }: { count: number; value: string | number }) => (
    <div className={cn('tabular-nums', count === 0 && 'text-text-quaternary')}>
      <div>{count}</div>
      <div className='text-[12px] text-text-tertiary'>
        {Number(value) > 0 ? formatMoney(String(value)) : ''}
      </div>
    </div>
  )
  return (
    <section className='mt-6'>
      <h2 className='text-[14px] font-semibold'>Pipeline</h2>
      <p className='mt-0.5 text-[13px] text-text-tertiary'>
        Leads at each stage and their value. A lead without a value counts as $0.
      </p>
      <div className='mt-2 overflow-x-auto rounded-lg border border-border'>
        <table className='w-full min-w-[40rem] text-[13px]'>
          <caption className='sr-only'>Leads and value per stage, per rep</caption>
          <thead>
            <tr className='border-b border-border text-[12px] text-text-tertiary'>
              <th
                scope='col'
                className='sticky start-0 bg-background px-3.5 py-2 text-start font-medium'
              >
                Rep
              </th>
              {PIPELINE.map(key => (
                <th key={key} scope='col' className='px-3 py-2 text-end font-medium'>
                  {STAGE_LABEL(key)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map(row => (
              <tr key={row.owner?.id ?? 'none'} className='border-b border-border'>
                <th
                  scope='row'
                  className={cn(
                    'sticky start-0 bg-background px-3.5 py-2 text-start font-medium',
                    !row.owner && 'text-text-tertiary'
                  )}
                >
                  {row.owner?.name ?? 'Unassigned'}
                </th>
                {PIPELINE.map(key => (
                  <td key={key} className='px-3 py-2 text-end align-top'>
                    <Cell {...stageOf(row, key)} />
                  </td>
                ))}
              </tr>
            ))}
            <tr className='font-semibold'>
              <th scope='row' className='sticky start-0 bg-background px-3.5 py-2 text-start'>
                Total
              </th>
              {PIPELINE.map(key => (
                <td key={key} className='px-3 py-2 text-end align-top'>
                  <Cell {...total(key)} />
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  )
}

/** The manager's view: each rep's open, overdue and due leads (Example 5). */
export const TeamView = ({ projectId }: { projectId: number | null }) => {
  const { data, isLoading, isError, refetch, isFetching } = useQuery(getLeadTeamQuery(projectId))
  if (isLoading) return <Skeleton className='mt-4 h-40 w-full rounded-lg' />
  if (isError || !data) {
    return (
      <div role='alert'>
        <PageEmpty
          compact
          icon={ILeads}
          title="Couldn't load the team"
          description='Check your connection, then try again.'
          action={<RetryButton onRetry={refetch} busy={isFetching} />}
        />
      </div>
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
  const cell = (row: (typeof data)[number], c: (typeof COLUMNS)[number]) =>
    cn(
      'tabular-nums',
      'red' in c && c.red && row[c.key] > 0 && 'font-semibold text-critical',
      row[c.key] === 0 && 'text-text-quaternary'
    )
  const pooled = data.reduce((n, row) => n + (row.pooled ?? 0), 0)
  return (
    <>
      {pooled > 0 && (
        <p
          role='status'
          className='mt-4 rounded-lg bg-warning/6 px-3.5 py-2 text-[13px] text-warning'
        >
          {pooled} lead{pooled === 1 ? ' is' : 's are'} waiting for a rep to clock in.
        </p>
      )}
      {/* Narrow: one card per rep, so no column hides past a scroll edge. */}
      <ul className='mt-4 flex flex-col gap-2 @2xl:hidden' aria-label='Leads per rep'>
        {data.map(row => (
          <li
            key={row.owner?.id ?? 'none'}
            className='rounded-lg border border-border px-3.5 py-2.5 text-[13px]'
          >
            <div className={cn('font-medium', !row.owner && 'text-text-tertiary')}>
              {row.owner?.name ?? 'Unassigned'}
            </div>
            <dl className='mt-1.5 grid grid-cols-3 gap-x-3 gap-y-1'>
              {COLUMNS.map(c => (
                <div key={c.key} className='flex flex-col'>
                  <dt className='text-[12px] text-text-tertiary'>{c.label}</dt>
                  <dd className={cell(row, c)}>{row[c.key]}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
      <div className='mt-4 hidden rounded-lg border border-border @2xl:block'>
        <table className='w-full text-[13px]'>
          <caption className='sr-only'>Open leads per rep</caption>
          <thead>
            <tr className='border-b border-border text-start text-[12px] text-text-tertiary'>
              <th scope='col' className='px-3.5 py-2 text-start font-medium'>
                Rep
              </th>
              {COLUMNS.map(c => (
                <th
                  key={c.key}
                  scope='col'
                  className='px-3 py-2 text-end font-medium whitespace-nowrap'
                >
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map(row => (
              <tr key={row.owner?.id ?? 'none'} className='border-b border-border last:border-b-0'>
                <th
                  scope='row'
                  className={cn(
                    'px-3.5 py-2 text-start font-medium',
                    !row.owner && 'text-text-tertiary'
                  )}
                >
                  {row.owner?.name ?? 'Unassigned'}
                </th>
                {COLUMNS.map(c => (
                  <td key={c.key} className={cn('px-3 py-2 text-end', cell(row, c))}>
                    {row[c.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <PipelineTable data={data} />
    </>
  )
}
