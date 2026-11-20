import * as React from 'react'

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

interface AdaptivePopoverProps {
  /** The clickable element that opens the surface. */
  trigger: React.ReactNode
  children: React.ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Drawer header title on touch; omit for no header. */
  title?: string
  /** Popover alignment on pointer devices. */
  align?: 'start' | 'center' | 'end'
  /** Popover side on pointer devices. */
  side?: 'top' | 'right' | 'bottom' | 'left'
  /** Let Radix flip the popover to keep it in view. Pass false where the
   * caller knows the requested side always fits and a flip would read as a
   * glitch (a picker jumping over its own trigger). Pointer devices only. */
  avoidCollisions?: boolean
  /** Extra classes for the popover content (e.g. a fixed width). */
  popoverClassName?: string
  /** Extra classes for the drawer content (e.g. a fixed height). */
  drawerClassName?: string
}

// The touch-vs-pointer shell shared by pickers with arbitrary bodies: a vaul
// bottom sheet on touch (safe-area padding + focus handling come from
// DrawerContent), a popover otherwise. Bodies differ per call site and are
// passed as children — this only owns the adaptive wrapper. (Simple option
// lists should use OptionMenu/ActionMenu instead.)
export function AdaptivePopover({
  trigger,
  children,
  open,
  onOpenChange,
  title,
  align = 'start',
  side,
  avoidCollisions,
  popoverClassName,
  drawerClassName
}: AdaptivePopoverProps) {
  const hoverless = useHoverless()

  if (hoverless) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerTrigger asChild>{trigger}</DrawerTrigger>
        <DrawerContent className={drawerClassName}>
          {title && (
            <DrawerHeader className='shrink-0 border-b border-border px-4 py-3 text-left group-data-[vaul-drawer-direction=bottom]/drawer-content:text-left'>
              <DrawerTitle className='text-[14px]'>{title}</DrawerTitle>
            </DrawerHeader>
          )}
          {children}
        </DrawerContent>
      </Drawer>
    )
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        align={align}
        side={side}
        avoidCollisions={avoidCollisions}
        className={cn('overflow-hidden rounded-lg border-border p-0', popoverClassName)}
        style={{ boxShadow: 'var(--dropdown-shadow)' }}
        onOpenAutoFocus={e => e.preventDefault()}
      >
        {children}
      </PopoverContent>
    </Popover>
  )
}
