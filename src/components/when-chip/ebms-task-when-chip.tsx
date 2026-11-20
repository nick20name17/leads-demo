import { Calendar as CalendarIcon, ChevronDown } from 'lucide-react'
import { useState } from 'react'
import type { Matcher } from 'react-day-picker'

import { AdaptivePopover } from '@/components/ui/adaptive-popover'
import { CalendarLazy } from '@/components/ui/calendar-lazy'
import { useHoverless } from '@/hooks/use-hoverless'
import { cn } from '@/lib/utils'

import { fromISODate, toISODate } from './calendar-lib'
import { CHIP_SEGMENT, CHIP_SURFACE, shortDate, fmtTime } from './ebms-task-chrome'
import { TimeInput } from './ebms-task-time-input'

/**
 * One schedule in one chip: the labelled date opens a calendar, the time sits
 * in a second segment behind a hairline. EBMS keeps date and time as two
 * columns, so they stay two values (not one Date, which is what DatePicker's
 * `showTime` would give) — but as one control, because "Start" and its clock
 * are one thing to read. The time segment appears only once a date exists: a
 * bare `--:--` next to nothing named nothing.
 */
export function WhenChip({
  label,
  date,
  time,
  canDate,
  canTime,
  onDate,
  onTime,
  disabledDays
}: {
  label: string
  date: string | null
  time: string
  canDate: boolean
  canTime: boolean
  onDate: (v: string | null) => void
  onTime: (v: string) => void
  /** Days the calendar won't offer, e.g. `{ before: new Date() }`. */
  disabledDays?: Matcher
}) {
  const [open, setOpen] = useState(false)
  const hoverless = useHoverless()
  const shown = shortDate(date)
  const showTime = canTime && (!!date || !!time)
  // Three chips side by side must each say which schedule they are — a bare
  // "Aug 12" next to "Aug 13" is unreadable without the label.
  const dateBody = (
    <>
      <CalendarIcon className='size-3.5 shrink-0 text-text-tertiary' aria-hidden />
      <span className={cn('shrink-0', shown && 'text-text-tertiary')}>{label}</span>
      {shown && <span className='truncate'>{shown}</span>}
    </>
  )

  if (!canDate && !canTime) {
    if (!date && !time) return null
    return (
      <span
        className={cn(
          CHIP_SURFACE,
          'gap-1.5 bg-transparent px-2.5 ring-1 ring-border-light ring-inset'
        )}
      >
        {dateBody}
        {time && <span className='tabular-nums'>{fmtTime(time)}</span>}
      </span>
    )
  }

  return (
    <div className={cn(CHIP_SURFACE, !date && !time && 'text-text-tertiary')}>
      {canDate ? (
        // On touch this chip lives inside a bottom sheet, where a popover has
        // nowhere to go: it rendered below the fold with only the first week of
        // the month reachable. The sheet variant escapes the parent entirely.
        <AdaptivePopover
          open={open}
          onOpenChange={setOpen}
          title={hoverless ? label : undefined}
          align='start'
          // Never flips above the chip on a pointer device: the dialog sits
          // raised, so below always fits, and a calendar jumping over its
          // trigger reads as a glitch. (Touch gets a sheet regardless.)
          side='bottom'
          avoidCollisions={false}
          popoverClassName='w-auto p-0'
          trigger={
            <button type='button' className={cn(CHIP_SEGMENT, showTime && 'rounded-r-none pr-1.5')}>
              {dateBody}
              <ChevronDown className='size-3 shrink-0 text-text-tertiary' aria-hidden />
            </button>
          }
        >
          <CalendarLazy
            mode='single'
            selected={date ? fromISODate(date) : undefined}
            disabled={disabledDays}
            // Re-picking the selected day clears it — the surface carries no
            // Clear button of its own.
            onSelect={d => {
              onDate(d ? toISODate(d) : null)
              setOpen(false)
            }}
            autoFocus={!hoverless}
            className='p-2'
          />
        </AdaptivePopover>
      ) : (
        <span
          className={cn(CHIP_SEGMENT, 'pointer-events-none', showTime && 'rounded-r-none pr-1.5')}
        >
          {dateBody}
        </span>
      )}
      {showTime && (
        <>
          <span className='h-4 w-px shrink-0 bg-border-light' aria-hidden />
          <TimeInput
            label={label}
            value={time}
            onChange={onTime}
            className={cn(
              CHIP_SEGMENT,
              'gap-1 rounded-l-none pr-1.5 pl-2 focus-within:ring-2 focus-within:ring-ring/50'
            )}
          />
        </>
      )}
    </div>
  )
}

/** One label/value line in the read-only rail. */
export function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className='flex items-baseline justify-between gap-3'>
      <span className='shrink-0 text-[13px] text-text-tertiary'>{label}</span>
      <span className='min-w-0 truncate text-right text-[13px] font-medium text-foreground'>
        {children}
      </span>
    </div>
  )
}
