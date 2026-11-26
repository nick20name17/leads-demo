import { useQuery } from '@tanstack/react-query'
import { ChevronDown, ChevronRight, CircleCheck, Forward } from 'lucide-react'
import { useState } from 'react'

import { getLeadTodayQuery } from '@/api/lead/query'
import type { LeadRow } from '@/api/lead/schema'
import { PageEmpty } from '@/components/common/page-empty'
import { ILeads } from '@/components/ds'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { useAuth } from '@/providers/auth'

import { LeadRowItem } from './lead-row'
import { RetryButton } from './retry-button'
import { ShiftToggle } from './shift-toggle'

const GROUPS: { bucket: string; label: string; red?: boolean }[] = [
  { bucket: 'new', label: 'New leads: call these first' },
  { bucket: 'overdue', label: 'Overdue', red: true },
  { bucket: 'no_next', label: 'No next date' },
  { bucket: 'today', label: 'Due today' }
]

const Section = ({
  label,
  count,
  red,
  children
}: {
  label: string
  count: number
  red?: boolean
  children: React.ReactNode
}) => (
  <section className='mt-5'>
    <h2
      className={cn(
        'mb-1.5 flex items-center gap-2 text-[12px] font-semibold tracking-wide uppercase',
        red ? 'text-critical' : 'text-text-tertiary'
      )}
    >
      {label}
      <span className='tabular-nums'>{count}</span>
    </h2>
    <div className='overflow-hidden rounded-lg border border-border'>{children}</div>
  </section>
)

/**
 * A rep's calls for today (L-02): new first, then overdue, then no next
 * date, then due today by time. Logging a contact moves a lead to Done.
 * When the list is empty, tomorrow's calls can be shown here (L-03); that
 * changes no dates.
 */
export const TodayView = ({ projectId }: { projectId: number | null }) => {
  const { user } = useAuth()
  const { data, isLoading, isError, refetch, isFetching } = useQuery(getLeadTodayQuery(projectId))
  const [showDone, setShowDone] = useState(false)
  const [pulled, setPulled] = useState(false)

  if (isLoading) {
    return (
      <div className='flex flex-col gap-2 pt-4'>
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className='h-12 w-full rounded-lg' />
        ))}
      </div>
    )
  }
  if (isError || !data) {
    return (
      <div role='alert'>
        <PageEmpty
          icon={ILeads}
          title="Couldn't load today's calls"
          description='Check your connection, then try again.'
          action={<RetryButton onRetry={refetch} busy={isFetching} />}
        />
      </div>
    )
  }

  const { remaining, done, tomorrow } = data
  const total = remaining.length + done.length
  const pct = total ? Math.round((done.length / total) * 100) : 100
  const hour = new Date().getHours()
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const dateLabel = new Date(`${data.date}T12:00:00`).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  })
  const rows = (leads: LeadRow[]) =>
    leads.map(lead => <LeadRowItem key={lead.id} lead={lead} mode='today' />)

  return (
    <div className='pb-8'>
      <ShiftToggle projectId={projectId} />
      <div className='mt-4 flex flex-col gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-end sm:justify-between'>
        <div>
          <div className='text-[12px] text-text-tertiary'>{dateLabel}</div>
          <h2 className='mt-0.5 text-[16px] font-semibold text-balance text-foreground'>
            {hello}
            {user?.first_name ? `, ${user.first_name}` : ''}.{' '}
            {remaining.length
              ? `${remaining.length} call${remaining.length === 1 ? '' : 's'} to make.`
              : "You're all caught up."}
          </h2>
        </div>
        <div className='w-full sm:w-56'>
          <div className='flex justify-between text-[12px] text-text-tertiary tabular-nums'>
            <span>
              <b className='text-foreground'>{done.length}</b> done ·{' '}
              <b className='text-foreground'>{remaining.length}</b> to go
            </span>
            <span>{pct}%</span>
          </div>
          <div className='mt-1 h-1.5 overflow-hidden rounded-full bg-bg-active'>
            <div className='h-full rounded-full bg-emerald-500' style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      {remaining.length === 0 && (
        <div className='mt-8 flex flex-col items-center text-center'>
          <CircleCheck className='size-8 text-success' />
          <h3 className='mt-2 text-[14px] font-semibold'>That's everything for today.</h3>
          <p className='mt-1 text-[13px] text-text-tertiary'>
            Every lead you had due has a contact logged and a next date.
          </p>
          {tomorrow.length > 0 && !pulled && (
            <Button variant='outline' size='sm' className='mt-4' onClick={() => setPulled(true)}>
              <Forward />
              Show tomorrow's {tomorrow.length} call{tomorrow.length === 1 ? '' : 's'}
            </Button>
          )}
        </div>
      )}

      {GROUPS.map(group => {
        const leads = remaining.filter(l => l.bucket === group.bucket)
        if (!leads.length) return null
        return (
          <Section key={group.bucket} label={group.label} count={leads.length} red={group.red}>
            {rows(leads)}
          </Section>
        )
      })}

      {pulled && tomorrow.length > 0 && (
        <Section label='Tomorrow' count={tomorrow.length}>
          {rows(tomorrow)}
        </Section>
      )}

      {done.length > 0 && (
        <section className='mt-5'>
          <button
            type='button'
            className='flex items-center gap-1 text-[12px] font-semibold tracking-wide text-text-tertiary uppercase transition-colors duration-80 hover:text-foreground'
            aria-expanded={showDone}
            onClick={() => setShowDone(v => !v)}
          >
            {showDone ? (
              <ChevronDown className='size-3.5' />
            ) : (
              <ChevronRight className='size-3.5' />
            )}
            Done today <span className='tabular-nums'>{done.length}</span>
          </button>
          {showDone && (
            <div className='mt-1.5 overflow-hidden rounded-lg border border-border'>
              {done.map(lead => (
                <LeadRowItem key={lead.id} lead={lead} mode='today' done />
              ))}
            </div>
          )}
        </section>
      )}

      {remaining.length > 0 && tomorrow.length > 0 && (
        <p className='mt-4 text-[12.5px] text-text-tertiary'>
          {tomorrow.length} more due tomorrow.
        </p>
      )}
    </div>
  )
}
