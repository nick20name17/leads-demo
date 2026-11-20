/**
 * Calendar core: event shape + month/track layout.
 *
 * Events are source-discriminated so EBMS entities (orders, proposals, jobs…)
 * plug in beside native tasks.
 */

import type { CalendarWriteMode } from '@/api/calendar/schema'

export interface CalendarEvent {
  /** Source key from the backend registry ('task', 'job', …) */
  source: string
  /** Source-scoped id (task pk, EBMS autoid…) */
  id: string
  title: string
  /** ISO yyyy-mm-dd (inclusive); missing = unscheduled (tray) */
  start?: string | null
  /** ISO yyyy-mm-dd (inclusive) */
  end?: string | null
  /** Resolved display color (hex or CSS color) */
  color: string
  /** Short id chip shown on the bar (e.g. "#42", "J-2041") */
  code?: string
  /** A PERSON — rendered as an initials avatar. */
  meta?: string
  /** Free text rendered after the title (EBMS tasks: the work description,
   * since their title is only the type). Never an avatar. */
  subtitle?: string
  /** Short state label rendered as a chip ahead of the title (batches: the
   * ERP's own STAT — 'Scheduled', 'In Process', 'Materials Ordered'…). */
  status?: string
  writeMode?: CalendarWriteMode
  nativeStart?: string | null
  nativeEnd?: string | null
  overridden?: boolean
  /** Explicit per-event drag flag; when set, overrides source-level editability. */
  editable?: boolean
}

/** Initials for an avatar from a display name ("Jane Doe" → "JD"). */
export function nameInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .map(p => Array.from(p))
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? parts[0]?.[1] ?? '')).toUpperCase()
}

/** Toast subtitle describing what a reschedule actually did. */
export const WRITE_MODE_TOAST: Record<CalendarWriteMode, string> = {
  web: 'app event moved',
  overlay: 'overlay only · EBMS unchanged',
  ebms: 'written back to EBMS',
  config: 'overlay (write-back configurable)'
}

// ── Date helpers (local-time, ISO date strings) ──────────────

const pad = (n: number) => String(n).padStart(2, '0')

export const toISODate = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const fromISODate = (s: string) => {
  const [y = 0, m = 1, d = 1] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const addDays = (d: Date, n: number) => {
  const r = new Date(d)
  r.setDate(r.getDate() + n)
  return r
}

export const isSameDay = (a: Date, b: Date) => toISODate(a) === toISODate(b)

/** Whole days from ISO date a to ISO date b (b - a). */
export const diffDays = (a: string, b: string) =>
  Math.round((fromISODate(b).getTime() - fromISODate(a).getTime()) / 86400000)

/** Weeks (rows of 7 Dates, Sun-first) covering the given month. */
export function monthGridRange(month: Date): { start: Date; end: Date } {
  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  const start = addDays(first, -first.getDay())
  const monthEnd = new Date(month.getFullYear(), month.getMonth() + 1, 0)
  const end = addDays(monthEnd, 6 - monthEnd.getDay())
  return { start, end }
}

export function buildMonthWeeks(month: Date): Date[][] {
  const { start, end } = monthGridRange(month)
  const weeks: Date[][] = []
  for (let d = start; d <= end; d = addDays(d, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(d, i)))
  }
  return weeks
}

// ── Views ────────────────────────────────────────────────────

export type CalendarView = 'month' | 'month_grid' | 'week' | 'day' | 'agenda'

/**
 * `short` is what the picker's own button says — the menu can afford
 * "Month (Google/Outlook)", a phone header cannot.
 *
 * The two month views differ on a phone only: `month` is the dot calendar over
 * the selected day's list, `month_grid` is the cell grid every other calendar
 * shows, which is what somebody arriving from Google or Outlook expects. On a
 * wide pane both are the grid.
 */
export const CALENDAR_VIEWS: {
  value: CalendarView
  label: string
  short?: string
  hint: string
}[] = [
  { value: 'month', label: 'Month', hint: 'M' },
  { value: 'month_grid', label: 'Month (Google/Outlook)', short: 'Grid', hint: 'G' },
  { value: 'week', label: 'Week', hint: 'W' },
  { value: 'day', label: 'Day', hint: 'D' },
  { value: 'agenda', label: 'Agenda', hint: 'A' }
]

/** The unit a view steps by, for labels that have to name it. */
export const VIEW_UNIT: Record<CalendarView, string> = {
  month: 'month',
  month_grid: 'month',
  week: 'week',
  day: 'day',
  agenda: 'range'
}

/** Days the agenda lists forward from its anchor. */
export const AGENDA_DAYS = 30

/** The week (Sun-first) containing the given day. */
export function weekRange(anchor: Date): { start: Date; end: Date } {
  const start = addDays(anchor, -anchor.getDay())
  return { start, end: addDays(start, 6) }
}

/** Inclusive date range a view needs fetched for its anchor day. */
export function viewRange(view: CalendarView, anchor: Date): { start: Date; end: Date } {
  switch (view) {
    case 'month':
    case 'month_grid':
      return monthGridRange(anchor)
    case 'week':
      return weekRange(anchor)
    case 'day':
      return { start: anchor, end: anchor }
    case 'agenda':
      return { start: anchor, end: addDays(anchor, AGENDA_DAYS - 1) }
  }
}

/** Move the anchor by n of the view's own unit (months, weeks, days, agenda spans). */
export function shiftAnchor(view: CalendarView, anchor: Date, n: number): Date {
  switch (view) {
    case 'month':
    case 'month_grid':
      return new Date(anchor.getFullYear(), anchor.getMonth() + n, 1)
    case 'week':
      return addDays(anchor, n * 7)
    case 'day':
      return addDays(anchor, n)
    case 'agenda':
      return addDays(anchor, n * AGENDA_DAYS)
  }
}

const MONTH_SHORT = { month: 'short' } as const

/** Header label for the current view + anchor ("August 2026", "Aug 16 – 22, 2026"…). */
export function viewTitle(view: CalendarView, anchor: Date): string {
  if (view === 'month' || view === 'month_grid') {
    return anchor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  }
  if (view === 'day') {
    return anchor.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    })
  }
  const { start, end } = viewRange(view, anchor)
  const startLabel = start.toLocaleDateString('en-US', MONTH_SHORT)
  const endLabel = end.toLocaleDateString('en-US', MONTH_SHORT)
  // Same month reads as "Aug 16 – 22"; a straddling range needs both names.
  const head =
    startLabel === endLabel && start.getFullYear() === end.getFullYear()
      ? `${startLabel} ${start.getDate()} – ${end.getDate()}`
      : `${startLabel} ${start.getDate()} – ${endLabel} ${end.getDate()}`
  return start.getFullYear() === end.getFullYear()
    ? `${head}, ${end.getFullYear()}`
    : `${head}, ${start.getFullYear()} – ${end.getFullYear()}`
}

/** Every day in an inclusive range. */
export function daysInRange(start: Date, end: Date): Date[] {
  const days: Date[] = []
  for (let d = new Date(start); d <= end; d = addDays(d, 1)) days.push(d)
  return days
}

/**
 * Events keyed by every ISO day they cover, clamped to the visible range.
 *
 * Clamping matters: an event whose end runs months (or years) past the screen
 * must not walk a map entry per day it covers.
 */
export function eventsByDay(
  events: CalendarEvent[],
  rangeStart: Date,
  rangeEnd: Date
): Map<string, CalendarEvent[]> {
  const map = new Map<string, CalendarEvent[]>()
  for (const event of events) {
    if (!event.start) continue
    const rawStart = fromISODate(event.start)
    const rawEnd = fromISODate(event.end || event.start)
    const end = rawEnd > rangeEnd ? rangeEnd : rawEnd
    for (let d = rawStart < rangeStart ? new Date(rangeStart) : rawStart; d <= end;) {
      const key = toISODate(d)
      const list = map.get(key)
      if (list) list.push(event)
      else map.set(key, [event])
      d.setDate(d.getDate() + 1)
    }
  }
  for (const list of map.values()) list.sort((a, b) => a.title.localeCompare(b.title))
  return map
}

// ── Event colors ─────────────────────────────────────────────

/**
 * A source color as a tinted surface with the color itself as text.
 *
 * White on the raw fill measures 2.15:1 on the amber PO color and 2.77:1 on the
 * order blue — both far under 4.5:1 for 12px text. Mixing the color into the
 * page background instead keeps the source recognisable and the title readable
 * in either appearance.
 */
export const tintStyle = (color: string) => ({
  backgroundColor: `color-mix(in oklab, ${color} 14%, var(--background))`,
  color: `color-mix(in oklab, ${color} 78%, var(--foreground))`
})
