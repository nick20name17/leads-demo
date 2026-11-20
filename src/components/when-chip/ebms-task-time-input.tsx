import { Clock } from 'lucide-react'
import { useRef, useState } from 'react'

import { Input } from '@/components/ui/input'
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover'
import { useHoverless } from '@/hooks/use-hoverless'
import { cn } from '@/lib/utils'

import { fmtTime } from './ebms-task-chrome'

/** Lenient wall-clock parse: "9", "7:5", "930p", "2.30 pm" → "HH:MM". */
function parseTimeInput(raw: string): string | null {
  const s = raw.trim().toLowerCase().replace(/[.\s]/g, '')
  // Either "h:mm" or a bare digit run; a colon after 3+ digits is not a time.
  const m = s.match(/^(?:(\d{1,2}):(\d{1,2})|(\d{1,4}))(a|p)?m?$/)
  if (!m) return null
  const bare = m[3]
  // A colonless run packs the minutes into the last two digits: "930" is 9:30.
  let h = Number(bare != null ? (bare.length > 2 ? bare.slice(0, -2) : bare) : m[1])
  const min = bare != null ? (bare.length > 2 ? Number(bare.slice(-2)) : 0) : Number(m[2])
  if (m[4] === 'p' && h < 12) h += 12
  if (m[4] === 'a' && h === 12) h = 0
  if (h > 23 || min > 59) return null
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`
}

/** Half-hour steps, 00:00–23:30 — the suggestion list under the time input. */
const TIME_OPTIONS = Array.from(
  { length: 48 },
  (_, i) => `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`
)

/**
 * Row height in px — must stay in step with the options' `h-7`. The list opens
 * scrolled to the current value, and snapping that scroll to whole rows (so it
 * never opens on a half-cut option) needs the number in JS. For the same reason
 * the scroller has no vertical padding and `max-h-56` is exactly 8 rows.
 */
const OPTION_H = 28

/**
 * Time combobox (the Linear/Notion pattern): typing stays in the chip's own
 * input, a dropdown of half-hour suggestions opens on focus and filters as
 * you type; arrows + Enter or a click pick one. Free-typed values still work
 * ("930p", "7:5") — commit on Enter/blur, invalid input reverts. Not
 * `<input type="time">`: Chrome renders that in the BROWSER's locale clock,
 * so a uk/de user saw "14:30" while the rest of the app reads "2:30 PM".
 * The stored value stays "HH:MM" for the API.
 */
export function TimeInput({
  label,
  value,
  onChange,
  className
}: {
  label: string
  value: string
  onChange: (v: string) => void
  /** Styles the chip that anchors the dropdown (the list matches its width). */
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const hoverless = useHoverless()
  const [text, setText] = useState(() => (value ? fmtTime(value) : ''))
  const [typed, setTyped] = useState(false)
  const [active, setActive] = useState(-1)
  const listRef = useRef<HTMLDivElement>(null)
  const chipRef = useRef<HTMLLabelElement>(null)
  // Re-derive on an outside change (Discard, a refetch) without an effect.
  const [seen, setSeen] = useState(value)
  if (value !== seen) {
    setSeen(value)
    setText(value ? fmtTime(value) : '')
  }

  // Focusing shows the full list; it narrows only once the user types, so a
  // committed "2:30 PM" doesn't collapse the list to itself on reopen.
  const query = typed
    ? text
        .trim()
        .toLowerCase()
        .replace(/[.\s:]/g, '')
    : ''
  const options = query
    ? TIME_OPTIONS.filter(
        t =>
          fmtTime(t).toLowerCase().replace(/[\s:]/g, '').startsWith(query) ||
          t.replace(':', '').startsWith(query)
      )
    : TIME_OPTIONS

  const pick = (t: string) => {
    onChange(t)
    setText(fmtTime(t))
    setOpen(false)
    setTyped(false)
    setActive(-1)
  }

  const commit = () => {
    if (!text.trim()) {
      onChange('')
      setText('')
      return
    }
    const parsed = parseTimeInput(text)
    if (parsed) {
      onChange(parsed)
      setText(fmtTime(parsed))
    } else {
      setText(value ? fmtTime(value) : '')
    }
  }

  // Runs when the (portaled, lazily mounted) list node actually appears — an
  // effect keyed on `open` fires too early and misses it.
  const attachList = (el: HTMLDivElement | null) => {
    listRef.current = el
    if (!el) return
    // Open centered on the current value (or a 9:00 AM anchor), snapped to a
    // whole row. Manual math, not scrollIntoView: only the list may move,
    // never the page behind it.
    const target = el.querySelector<HTMLElement>('[data-sel=true], [data-anchor=true]')
    if (target) {
      const centered = target.offsetTop - (el.clientHeight - OPTION_H) / 2
      el.scrollTop = Math.max(0, Math.round(centered / OPTION_H) * OPTION_H)
    }
    // The hosting Dialog's scroll lock preventDefaults wheel events on
    // portaled popovers (outside its DOM subtree), so the list scrolls itself.
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      e.stopPropagation()
      el.scrollTop += e.deltaY
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    // Returning a cleanup means React never calls this ref with null, so the
    // ref has to be cleared here or it keeps a detached node.
    return () => {
      el.removeEventListener('wheel', onWheel)
      listRef.current = null
    }
  }

  const openList = () => {
    setOpen(true)
    setTyped(false)
    setActive(-1)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      {/* The anchor is the whole chip, so the dropdown matches its width. */}
      <PopoverAnchor asChild>
        <label ref={chipRef} className={className}>
          <Clock className='size-3.5 shrink-0 text-text-tertiary' aria-hidden />
          <Input
            role='combobox'
            aria-expanded={open}
            aria-label={`${label} time`}
            placeholder='Add time'
            value={text}
            onFocus={openList}
            onClick={() => !open && openList()}
            onChange={e => {
              setText(e.target.value)
              setTyped(true)
              setActive(-1)
              if (!open) setOpen(true)
            }}
            onBlur={commit}
            onKeyDown={e => {
              if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault()
                if (!open) return openList()
                if (options.length === 0) return
                const down = e.key === 'ArrowDown'
                // From nothing selected, Down starts at the first option and Up
                // at the last; after that it wraps.
                const next =
                  active === -1
                    ? down
                      ? 0
                      : options.length - 1
                    : (active + (down ? 1 : -1) + options.length) % options.length
                setActive(next)
                listRef.current?.children[next]?.scrollIntoView({ block: 'nearest' })
              } else if (e.key === 'Enter') {
                e.preventDefault()
                const picked = options[active]
                if (open && picked != null) pick(picked)
                else {
                  commit()
                  setOpen(false)
                }
              } else if (e.key === 'Escape') {
                setText(value ? fmtTime(value) : '')
                setOpen(false)
              }
            }}
            className='h-6 w-18 border-0 bg-transparent px-0.5 text-[13px] tabular-nums shadow-none focus-visible:ring-0 [@media(hover:none)]:h-9'
          />
        </label>
      </PopoverAnchor>
      <PopoverContent
        align='start'
        side='bottom'
        // Pinned below the input on pointer devices, where the surface it sits
        // in is always tall enough. On touch the same chip lives in a bottom
        // sheet, so the list has to be allowed to flip up rather than render
        // past the bottom of the screen.
        avoidCollisions={hoverless}
        onOpenAutoFocus={e => e.preventDefault()}
        // The chip is an Anchor, not a Trigger, so Radix doesn't know that a
        // press on it belongs to this popover: it dismissed on the very
        // pointerdown that opened the list, and focus reopened it a tick later
        // — one full close/open animation, read as a flicker. Clicks inside
        // the chip are the input's own business.
        onInteractOutside={e => {
          if (chipRef.current?.contains(e.target as Node)) e.preventDefault()
        }}
        className='w-(--radix-popover-trigger-width) overflow-hidden p-0'
      >
        <div
          ref={attachList}
          role='listbox'
          aria-label={`${label} time`}
          className='flex max-h-56 flex-col overflow-y-auto px-1'
        >
          {options.map((t, i) => (
            <button
              key={t}
              type='button'
              role='option'
              aria-selected={t === value}
              data-sel={t === value || undefined}
              data-anchor={(!value && t === '09:00') || undefined}
              // preventDefault keeps focus in the input so blur-commit
              // doesn't race the click.
              onMouseDown={e => e.preventDefault()}
              onClick={() => pick(t)}
              className={cn(
                'flex h-7 w-full shrink-0 items-center rounded-md px-2 text-left text-[13px] tabular-nums transition-colors duration-80 hover:bg-bg-hover [@media(hover:none)]:h-11',
                i === active && 'bg-bg-hover',
                t === value && 'bg-bg-active font-medium'
              )}
            >
              {fmtTime(t)}
            </button>
          ))}
          {options.length === 0 && (
            <p className='flex h-7 items-center px-2 text-[13px] text-text-tertiary'>
              No matching time
            </p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
