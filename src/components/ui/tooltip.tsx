import { Tooltip as TooltipPrimitive } from 'radix-ui'
import * as React from 'react'

import { useHoverless } from '@/hooks/use-hoverless'
import { cn } from '@/lib/utils'

const TooltipProvider = ({
  delayDuration = 0,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Provider>) => (
  <TooltipPrimitive.Provider
    data-slot='tooltip-provider'
    delayDuration={delayDuration}
    {...props}
  />
)

// A tap that lands on an enabled control performs that action — showing the
// tooltip too would just be noise. Tap-tooltips are for everything else:
// disabled controls (paired with pointer-events-none so the tap reaches the
// trigger wrapper), truncated text, badges.
const INTERACTIVE =
  'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [role=button]:not([aria-disabled=true])'

const TOUCH_DISMISS_MS = 2500

const TouchTapContext = React.createContext<((e: React.MouseEvent) => void) | null>(null)

const Tooltip = ({
  open,
  onOpenChange,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Root>) => {
  const hoverless = useHoverless()
  const [touchOpen, setTouchOpen] = React.useState(false)
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  React.useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    },
    []
  )

  const handleTap = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement
    if (target.closest(INTERACTIVE)) return
    setTouchOpen(true)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setTouchOpen(false), TOUCH_DISMISS_MS)
  }

  // Explicitly controlled tooltips keep their contract on every device.
  if (!hoverless || open !== undefined) {
    return (
      <TooltipPrimitive.Root
        data-slot='tooltip'
        open={open}
        onOpenChange={onOpenChange}
        {...props}
      />
    )
  }

  return (
    <TouchTapContext.Provider value={handleTap}>
      <TooltipPrimitive.Root
        data-slot='tooltip'
        open={touchOpen}
        onOpenChange={setTouchOpen}
        {...props}
      />
    </TouchTapContext.Provider>
  )
}

const TooltipTrigger = ({
  onClick,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Trigger>) => {
  const tap = React.useContext(TouchTapContext)
  return (
    <TooltipPrimitive.Trigger
      data-slot='tooltip-trigger'
      onClick={e => {
        onClick?.(e)
        if (!e.defaultPrevented) tap?.(e)
      }}
      {...props}
    />
  )
}

const TooltipContent = ({
  className,
  sideOffset = 0,
  children,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Content>) => (
  <TooltipPrimitive.Portal>
    <TooltipPrimitive.Content
      data-slot='tooltip-content'
      sideOffset={sideOffset}
      // Entrance is gated on `delayed-open` ONLY, and there is deliberately no exit.
      // Radix emits `instant-open` when a tooltip opens inside skipDelayDuration of
      // the last one closing — i.e. while sweeping a toolbar — so the first tooltip
      // after a pause animates in and the rest appear instantly, which is what a
      // 100+/day surface wants. An exit would fire on every one of those, trailing
      // ghost tooltips behind the cursor; keyframes can't retarget, so they overlap.
      // `data-open:` is not used here: Radix never emits a plain `open` state.
      className={cn(
        'z-50 w-fit max-w-xs origin-(--radix-tooltip-content-transform-origin) rounded-md bg-foreground px-3 py-1.5 text-xs text-background duration-150 ease-(--ease-enter) data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 data-[state=delayed-open]:zoom-in-95',
        className
      )}
      {...props}
    >
      {children}
      <TooltipPrimitive.Arrow className='z-50 size-2.5 translate-y-[calc(-50%-2px)] rotate-45 rounded-xs bg-foreground fill-foreground' />
    </TooltipPrimitive.Content>
  </TooltipPrimitive.Portal>
)

export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger }
