/** Sentinel for "no priority" — a SelectItem can't carry an empty value. */
export const NO_PRIORITY = 'none'

/** Same, for an unassigned task (TASK.EMP_ID ''). */
export const NO_ASSIGNEE = 'unassigned'

/** TASK.DESCR's own column width. The server enforces it too (400). */
export const DESCR_MAX = 75

/**
 * The command bar's chip (components/tasks/command-bar-meta-row.tsx). Kept in
 * step with it deliberately: this dialog and "new task" are the two places you
 * set a schedule, and they should not read as two different products.
 */
export const CHIP =
  'inline-flex h-8 max-w-full items-center gap-1.5 rounded-md bg-bg-secondary px-2.5 text-[13px] font-medium text-foreground transition-colors duration-80 hover:bg-bg-hover active:bg-bg-active disabled:pointer-events-none disabled:opacity-50'

/**
 * The same chip split in two, for the schedule chips: one background shape
 * (SURFACE) holding two independently hoverable halves (SEGMENT), so a date
 * and its time read as one control instead of two floating chips.
 */
export const CHIP_SURFACE =
  'inline-flex h-8 max-w-full items-center rounded-md bg-bg-secondary text-[13px] font-medium text-foreground'

export const CHIP_SEGMENT =
  'inline-flex h-8 min-w-0 items-center gap-1.5 rounded-md px-2.5 transition-colors duration-80 hover:bg-bg-hover active:bg-bg-active'

export const SECTION_LABEL =
  'text-[13px] font-semibold tracking-[0.06em] text-text-tertiary uppercase'

/** "0.000" reads as "0,000" in a comma locale and as noise in any locale. */
export const trimNum = (value: string) => {
  if (!value.trim()) return ''
  const n = Number(value)
  return Number.isFinite(n) ? String(n) : value
}

export const shortDate = (iso: string | null | undefined) => {
  if (!iso) return null
  const [y = 0, m = 1, d = 1] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

/**
 * "13:30" → "1:30 PM" — TASK times are wall-clock HH:MM, no timezone. Matches
 * DATE_FORMATS' `h:mm a`, which is the app's clock everywhere.
 */
export const fmtTime = (hhmm: string) => {
  const [h = 0, m = 0] = hhmm.split(':').map(Number)
  const h12 = h % 12 || 12
  return `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}
