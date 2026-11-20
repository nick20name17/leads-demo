import { XIcon } from 'lucide-react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import * as React from 'react'

import { Button } from '@/components/ui/button'
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  DrawerTrigger
} from '@/components/ui/drawer'
import { HoverlessVariantProvider, useHoverless, useHoverlessVariant } from '@/hooks/use-hoverless'
import { cn } from '@/lib/utils'

// On touch devices every ui/dialog becomes a vaul bottom-sheet drawer; on
// pointer devices it stays a centered Radix dialog. Only the Root reads the
// media query — every other part inherits its answer through
// HoverlessVariantProvider, so Root/Content/Title/Close can never come from
// different libraries (a Radix part inside a vaul root throws). Full-screen
// surfaces that must NOT become sheets (e.g. the image lightbox) use
// DialogPrimitive directly instead of these wrappers.

const Dialog = ({ ...props }: React.ComponentProps<typeof DialogPrimitive.Root>) => {
  const hoverless = useHoverless()
  return (
    <HoverlessVariantProvider value={hoverless}>
      {hoverless ? (
        <Drawer data-slot='dialog' {...props} />
      ) : (
        <DialogPrimitive.Root data-slot='dialog' {...props} />
      )}
    </HoverlessVariantProvider>
  )
}

const DialogTrigger = ({ ...props }: React.ComponentProps<typeof DialogPrimitive.Trigger>) => {
  const hoverless = useHoverlessVariant()
  if (hoverless) return <DrawerTrigger data-slot='dialog-trigger' {...props} />
  return <DialogPrimitive.Trigger data-slot='dialog-trigger' {...props} />
}

const DialogPortal = ({ ...props }: React.ComponentProps<typeof DialogPrimitive.Portal>) => (
  <DialogPrimitive.Portal data-slot='dialog-portal' {...props} />
)

const DialogClose = ({ ...props }: React.ComponentProps<typeof DialogPrimitive.Close>) => {
  const hoverless = useHoverlessVariant()
  if (hoverless) return <DrawerClose data-slot='dialog-close' {...props} />
  return <DialogPrimitive.Close data-slot='dialog-close' {...props} />
}

const DialogOverlay = ({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) => (
  <DialogPrimitive.Overlay
    data-slot='dialog-overlay'
    className={cn(
      'fixed inset-0 isolate z-50 bg-black/40 backdrop-blur-[2px] duration-100 ease-(--ease-enter) data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0',
      className
    )}
    {...props}
  />
)

const DialogContent = ({
  className,
  children,
  showCloseButton = true,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean
}) => {
  const hoverless = useHoverlessVariant()

  if (hoverless) {
    return (
      <DrawerContent className={className} {...props}>
        {children}
      </DrawerContent>
    )
  }

  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot='dialog-content'
        className={cn(
          'fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-xl bg-background text-sm ring-1 ring-foreground/10 duration-100 ease-(--ease-enter) outline-none sm:max-w-sm data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95',
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close data-slot='dialog-close' asChild>
            <Button variant='ghost' className='absolute top-3 right-3.5 z-10' size='icon-sm'>
              <XIcon />
              <span className='sr-only'>Close</span>
            </Button>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  )
}

const DialogHeader = ({ className, ...props }: React.ComponentProps<'div'>) => (
  <div
    data-slot='dialog-header'
    className={cn(
      'flex shrink-0 flex-col gap-1 p-4 pb-0 has-data-[slot=dialog-media]:items-center has-data-[slot=dialog-media]:text-center',
      className
    )}
    {...props}
  />
)

const DialogMedia = ({ className, ...props }: React.ComponentProps<'div'>) => (
  <div
    data-slot='dialog-media'
    className={cn(
      'mb-1 inline-flex size-12 items-center justify-center rounded-xl *:[svg:not([class*="size-"])]:size-6',
      className
    )}
    {...props}
  />
)

const DialogFooter = ({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<'div'> & {
  showCloseButton?: boolean
}) => (
  <div
    data-slot='dialog-footer'
    className={cn(
      'flex shrink-0 flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 sm:flex-row sm:justify-end',
      // Phone touch: full-width, comfortable 48px CTAs regardless of a caller's
      // compact button size. Scoped to max-sm so it only applies while the footer
      // is stacked (flex-col-reverse) — at sm+ it's a right-aligned row and
      // full-width would defeat justify-end / mr-auto layouts on touch tablets.
      'max-sm:[@media(hover:none)]:[&>button]:h-12 max-sm:[@media(hover:none)]:[&>button]:w-full max-sm:[@media(hover:none)]:[&>button]:text-[15px]',
      className
    )}
    {...props}
  >
    {children}
    {showCloseButton && (
      <DialogClose asChild>
        <Button variant='outline'>Close</Button>
      </DialogClose>
    )}
  </div>
)

const DialogBody = ({ className, ...props }: React.ComponentProps<'div'>) => (
  <div
    data-slot='dialog-body'
    className={cn(
      'min-h-0 flex-1 scrollbar-none overflow-y-auto overscroll-contain p-4 [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden',
      className
    )}
    {...props}
  />
)

const DialogTitle = ({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) => {
  const hoverless = useHoverlessVariant()
  if (hoverless) return <DrawerTitle data-slot='dialog-title' className={className} {...props} />
  return (
    <DialogPrimitive.Title
      data-slot='dialog-title'
      className={cn('text-base leading-none font-medium', className)}
      {...props}
    />
  )
}

const DialogDescription = ({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) => {
  const hoverless = useHoverlessVariant()
  if (hoverless)
    return <DrawerDescription data-slot='dialog-description' className={className} {...props} />
  return (
    <DialogPrimitive.Description
      data-slot='dialog-description'
      className={cn(
        'text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground',
        className
      )}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogMedia,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger
}
