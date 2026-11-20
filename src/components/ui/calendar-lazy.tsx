import * as React from 'react'

import { Skeleton } from '@/components/ui/skeleton'

import type { Calendar } from './calendar'

const LazyCalendar = React.lazy(() => import('./calendar').then(m => ({ default: m.Calendar })))

/**
 * Drop-in `Calendar` for popover/drawer call sites: react-day-picker stays out
 * of the route chunk and loads when the surface first opens (Radix/vaul mount
 * content on open, which is when React.lazy kicks off the import). The
 * fallback box matches the rendered calendar's footprint (252px wide, ~300px
 * tall) so the popover doesn't jump when the chunk lands. Call sites that
 * render a calendar eagerly on the page should keep importing
 * `@/components/ui/calendar` directly.
 */
export function CalendarLazy(props: React.ComponentProps<typeof Calendar>) {
  return (
    <React.Suspense
      fallback={
        <div aria-hidden className='mx-auto p-3'>
          {/* Touch call sites upsize cells to --spacing(11), so the fallback
              must grow with them or the drawer visibly jumps when the chunk
              lands (~344px wide vs the desktop popover's 252px). */}
          <Skeleton className='h-69 w-57 [@media(hover:none)]:h-84 [@media(hover:none)]:w-77' />
        </div>
      }
    >
      <LazyCalendar {...props} />
    </React.Suspense>
  )
}
