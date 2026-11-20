import { ChevronDown, Search, X } from 'lucide-react'
import { useState } from 'react'

import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger
} from '@/components/ui/drawer'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useHoverless } from '@/hooks/use-hoverless'
import { cn } from '@/lib/utils'

export function FilterPopover({
  label,
  valueLabel,
  active,
  icon,
  width = 'min-w-45',
  searchPlaceholder,
  children
}: {
  label: string
  /** Shown on the trigger in place of `label` — the chosen value, where there
   * is no separate active-filter chip to say it (the phone header). The sheet
   * keeps `label` as its title. */
  valueLabel?: string
  active: boolean
  icon?: React.ReactNode
  /** A width FLOOR, not a fixed width. The rows are whitespace-nowrap, so a
   * fixed `w-*` here silently truncates any option longer than it (an
   * "Outstanding (Sales Order)" that renders as "Outstanding (Sales O"). Pass
   * `min-w-*` so the popover can still grow to its longest option. */
  width?: string
  /** Set to put a filter box above the options. Only worth it for a list long
   * enough to scroll — a per-install employee roster, not four priorities. */
  searchPlaceholder?: string
  /** A function child receives the current search text and returns the rows it
   * matches. The query lives here rather than in the caller so every open
   * starts from the full list. */
  children: React.ReactNode | ((query: string) => React.ReactNode)
}) {
  const hoverless = useHoverless()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')

  // Reset on open rather than on close: clearing while the drawer animates out
  // would visibly repopulate the list it is dismissing.
  const onOpenChange = (next: boolean) => {
    if (next) setQuery('')
    setOpen(next)
  }

  const body = typeof children === 'function' ? children(query.trim()) : children
  const search = searchPlaceholder ? (
    <div className='flex items-center gap-1.5 border-b border-border px-2 py-1.5'>
      <Search className='size-3 shrink-0 text-text-tertiary' />
      <input
        // On touch the drawer would open with the keyboard covering the very
        // list you came to read.
        autoFocus={!hoverless}
        aria-label={searchPlaceholder}
        value={query}
        onChange={event => setQuery(event.target.value)}
        placeholder={searchPlaceholder}
        className='min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-text-tertiary'
      />
    </div>
  ) : null

  const trigger = (
    <button
      type='button'
      className={cn(
        'inline-flex h-10 items-center gap-1 rounded-[5px] border px-2.5 text-[13px] font-medium @3xl:h-7 @3xl:px-2',
        // 28px is the designed height on desktop and stays that way; the target
        // is grown to 40 with a pseudo-element instead. Vertical only: these
        // triggers sit in a gap-1.5 row, so widening would have neighbours
        // fighting over the same pixels.
        'relative after:absolute after:inset-x-0 after:content-[""] @3xl:after:-inset-y-1.5',
        'touch-manipulation transition-[color,background-color,scale] duration-80 hover:bg-bg-hover active:scale-96 active:bg-bg-active',
        active
          ? 'border-primary/30 bg-primary/5 text-foreground'
          : 'border-border bg-background text-text-secondary'
      )}
    >
      {icon}
      {valueLabel ?? label}
      <ChevronDown className='size-2.5 text-text-tertiary' />
    </button>
  )

  // Multi-select filters stay open while toggling, so the drawer is dismissed
  // by swipe/backdrop rather than closing on each selection.
  if (hoverless) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerTrigger asChild>{trigger}</DrawerTrigger>
        <DrawerContent>
          <DrawerHeader className='border-b border-border px-4 py-3 text-left group-data-[vaul-drawer-direction=bottom]/drawer-content:text-left'>
            <DrawerTitle className='text-[14px]'>{label}</DrawerTitle>
          </DrawerHeader>
          {search}
          {/* Upsize the shared filter rows for touch: desktop authors them at
              popover density (py-0.75/13px), which is far below a comfortable
              tap target in the bottom sheet. */}
          <div className='flex max-h-[60svh] flex-col overflow-y-auto px-2 py-1.5 [&>button]:min-h-11 [&>button]:gap-3 [&>button]:px-2.5 [&>button]:text-[15px]'>
            {body}
          </div>
        </DrawerContent>
      </Drawer>
    )
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        className={cn(
          width,
          // w-auto lets it size to the longest row; the cap keeps a stray long
          // value from running past the viewport edge.
          'w-auto max-w-[min(20rem,var(--radix-popover-content-available-width))]',
          'gap-0 overflow-hidden rounded-lg border-border',
          searchPlaceholder ? 'p-0' : 'p-1'
        )}
        align='start'
        style={{ boxShadow: 'var(--dropdown-shadow)' }}
      >
        {search}
        <div
          className={cn(
            'flex flex-col',
            // Only the searchable lists are long enough to need scrolling, and
            // an unconditional max-height would clip the short ones' padding.
            searchPlaceholder && 'max-h-70 overflow-y-auto p-1'
          )}
        >
          {body}
        </div>
      </PopoverContent>
    </Popover>
  )
}

export function FilterChip({
  children,
  onRemove
}: {
  children: React.ReactNode
  onRemove: () => void
}) {
  return (
    <span className='inline-flex items-center gap-1 rounded-[5px] border border-border bg-bg-secondary px-2 py-0.5 text-[13px] font-medium text-foreground'>
      {children}
      <button
        type='button'
        aria-label='Remove filter'
        className='ml-0.5 touch-manipulation rounded-[3px] p-0.5 text-text-tertiary transition-colors duration-80 hover:bg-bg-active hover:text-foreground active:bg-bg-active [@media(hover:none)]:-my-2.5 [@media(hover:none)]:p-3'
        onClick={onRemove}
      >
        <X className='size-3' />
      </button>
    </span>
  )
}
