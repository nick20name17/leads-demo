import { Link } from '@tanstack/react-router'
import { Check, Phone } from 'lucide-react'

import type { LeadRow as Lead } from '@/api/lead/schema'
import { cn } from '@/lib/utils'

import { STATUS_META, contactLine, formatNext, telHref, whenLabel } from './lead-format'

const TONE = {
  blue: 'text-blue-600 dark:text-blue-400',
  red: 'text-red-600 dark:text-red-400',
  muted: 'text-text-tertiary'
}

/**
 * One lead in a list. On Today the right side says when (New, 2 days
 * overdue, 10:00 AM); elsewhere the next contact. The phone icon dials from a
 * phone without opening the lead (L-19).
 */
export const LeadRowItem = ({
  lead,
  mode,
  showOwner,
  done,
  leading
}: {
  lead: Lead
  mode: 'today' | 'list'
  showOwner?: boolean
  done?: boolean
  leading?: React.ReactNode
}) => {
  const when = mode === 'today' ? whenLabel(lead) : null
  const meta = STATUS_META[lead.status]
  const line = contactLine(lead)
  return (
    <div
      className={cn(
        'flex items-center gap-2 border-b border-border px-3.5 last:border-b-0 hover:bg-bg-hover @2xl:px-4',
        done && 'opacity-60'
      )}
    >
      {leading}
      <Link
        to='/leads/$leadId'
        params={{ leadId: String(lead.id) }}
        className='flex min-w-0 flex-1 items-center gap-3 py-2.5'
      >
        <div className='min-w-0 flex-1'>
          <div className='flex flex-wrap items-center gap-x-2 gap-y-0.5'>
            <span className='min-w-0 truncate text-[13.5px] font-medium text-foreground'>
              {lead.display_name}
            </span>
            {mode === 'list' && (
              <span className={cn('rounded px-1.5 py-px text-[11px] font-medium', meta.chip)}>
                {meta.label}
              </span>
            )}
            <span className='text-[11.5px] text-text-tertiary'>{lead.source_label}</span>
          </div>
          <div className='mt-0.5 truncate text-[12px] text-text-tertiary'>
            {[showOwner ? (lead.owner?.name ?? 'Unassigned') : null, line]
              .filter(Boolean)
              .join(' · ') || ' '}
          </div>
        </div>
        <div className='shrink-0 text-right text-[12.5px] font-medium tabular-nums'>
          {done ? (
            <Check className='size-4 text-emerald-600' aria-label='Done today' />
          ) : when ? (
            <span className={TONE[when.tone]}>{when.text}</span>
          ) : (
            <span className={lead.next_contact_at ? 'text-text-secondary' : 'text-text-tertiary'}>
              {lead.status === 'won' || lead.status === 'lost' ? '' : formatNext(lead)}
            </span>
          )}
        </div>
      </Link>
      {lead.phone && (
        <a
          href={telHref(lead.phone)}
          className='flex size-9 shrink-0 items-center justify-center rounded-md text-text-tertiary transition-colors duration-80 hover:bg-bg-active hover:text-foreground'
          aria-label={`Call ${lead.display_name}`}
          title={lead.phone}
        >
          <Phone className='size-4' />
        </a>
      )}
    </div>
  )
}
