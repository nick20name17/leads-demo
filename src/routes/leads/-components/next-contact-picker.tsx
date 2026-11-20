import type { NextContact } from '@/api/lead/schema'
import { cn } from '@/lib/utils'
import { WhenChip } from '@/components/when-chip/ebms-task-when-chip'

/** What the picker holds: a local day (YYYY-MM-DD) and an optional time (HH:MM). */
export interface NextValue {
  date: string
  time: string
}

export const EMPTY_NEXT: NextValue = { date: '', time: '' }

const pad = (n: number) => String(n).padStart(2, '0')
export const localIsoDay = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

const inDays = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return localIsoDay(d)
}

const PRESETS: [number, string][] = [
  [1, 'Tomorrow'],
  [3, 'In 3 days'],
  [7, 'Next week'],
  [14, '2 weeks'],
  [30, '1 month']
]

/** Today or later, in the user's own day. */
export const nextIsValid = (value: NextValue) =>
  !!value.date && value.date >= localIsoDay(new Date())

/** The wire shape: a local day without a time is the start of that day. */
export const toNextContact = (value: NextValue): NextContact => {
  if (!value.date) return { next_contact_at: null, next_contact_has_time: false }
  const [y = 0, m = 1, d = 1] = value.date.split('-').map(Number)
  const [hh = 0, mm = 0] = value.time ? value.time.split(':').map(Number) : []
  return {
    next_contact_at: new Date(y, m - 1, d, hh, mm).toISOString(),
    next_contact_has_time: !!value.time
  }
}

export const NextContactPicker = ({
  value,
  onChange,
  id,
  describedBy
}: {
  value: NextValue
  onChange: (value: NextValue) => void
  id?: string
  /** The hint or error under the picker. */
  describedBy?: string
}) => {
  return (
    <div
      role='group'
      aria-labelledby={id}
      aria-describedby={describedBy}
      className='flex flex-col items-start gap-2'
    >
      <div className='flex flex-wrap gap-1.5'>
        {PRESETS.map(([days, label]) => {
          const day = inDays(days)
          return (
            <button
              key={days}
              type='button'
              aria-pressed={value.date === day}
              className={cn(
                'h-8 rounded-md border px-2.5 text-[12.5px] font-medium transition-[color,background-color,border-color,scale] duration-80 active:scale-96 sm:h-7',
                value.date === day
                  ? 'border-text-tertiary bg-bg-active text-foreground'
                  : 'border-border text-text-secondary hover:bg-bg-hover hover:text-foreground'
              )}
              onClick={() => onChange({ ...value, date: day })}
            >
              {label}
            </button>
          )
        })}
      </div>
      <WhenChip
        label='Date'
        date={value.date || null}
        time={value.time}
        canDate
        canTime
        disabledDays={{ before: new Date() }}
        onDate={date => onChange({ date: date ?? '', time: date ? value.time : '' })}
        onTime={time => onChange({ ...value, time })}
      />
    </div>
  )
}
