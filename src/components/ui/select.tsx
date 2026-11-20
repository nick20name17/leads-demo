import { CheckIcon, ChevronDownIcon, ChevronUpIcon } from 'lucide-react'
import { Select as SelectPrimitive } from 'radix-ui'
import * as React from 'react'

import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger
} from '@/components/ui/drawer'
import { HoverlessVariantProvider, useHoverless, useHoverlessVariant } from '@/hooks/use-hoverless'
import { cn } from '@/lib/utils'

const TRIGGER_CLASSES =
  'flex w-fit max-w-full min-w-0 items-center justify-between gap-1.5 rounded-md border border-border bg-background py-1.5 pr-2 pl-2.5 text-[13px] whitespace-nowrap transition-[border-color,box-shadow] duration-250 ease-(--ease) outline-none select-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-1 aria-invalid:ring-destructive/20 data-placeholder:text-text-tertiary data-[size=default]:h-10 data-[size=sm]:h-7 sm:data-[size=default]:h-9 *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-1.5 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*=size-])]:size-3.5'

// On touch the picker becomes a bottom-sheet drawer (comfortable 48px rows,
// checkmark on the selected value) — a Radix popover anchored to a trigger is
// fiddly on a phone. Desktop keeps the exact Radix Select. Call sites are
// unchanged: the same <Select>/<SelectTrigger>/<SelectContent>/<SelectItem>
// composition works for both; on touch we introspect the item children to
// build the sheet and to show the selected label in the trigger.
type SelectTouchCtx = {
  value: string | undefined
  selectedLabel: React.ReactNode
}
const SelectTouchContext = React.createContext<SelectTouchCtx | null>(null)

type CollectedItem = {
  value: string
  label: React.ReactNode
  disabled?: boolean
}

function collectSelectItems(node: React.ReactNode, acc: CollectedItem[]) {
  React.Children.forEach(node, child => {
    if (!React.isValidElement(child)) return
    if (child.type === SelectItem) {
      const p = child.props as {
        value: string
        children?: React.ReactNode
        disabled?: boolean
      }
      acc.push({ value: p.value, label: p.children, disabled: p.disabled })
      return
    }
    const p = child.props as { children?: React.ReactNode }
    if (p?.children) collectSelectItems(p.children, acc)
  })
}

const TouchSelect = ({
  value: controlledValue,
  defaultValue,
  onValueChange,
  disabled,
  children,
  ...rest
}: React.ComponentProps<typeof SelectPrimitive.Root>) => {
  const [open, setOpen] = React.useState(false)
  const [internal, setInternal] = React.useState<string | undefined>(
    typeof defaultValue === 'string' ? defaultValue : undefined
  )
  const value = controlledValue !== undefined ? (controlledValue as string) : internal

  const childArr = React.Children.toArray(children)
  const trigger = childArr.find(
    (c): c is React.ReactElement => React.isValidElement(c) && c.type === SelectTrigger
  )
  const content = childArr.find(
    (c): c is React.ReactElement => React.isValidElement(c) && c.type === SelectContent
  )

  // Non-standard composition — fall back to the Radix popover so nothing breaks.
  if (!trigger || !content) {
    return (
      <SelectPrimitive.Root
        data-slot='select'
        value={controlledValue}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        disabled={disabled}
        {...rest}
      >
        {children}
      </SelectPrimitive.Root>
    )
  }

  const setValue = (v: string) => {
    if (controlledValue === undefined) setInternal(v)
    onValueChange?.(v)
    setOpen(false)
  }

  const items: CollectedItem[] = []
  collectSelectItems((content.props as { children?: React.ReactNode }).children, items)
  const selected = items.find(i => i.value === value)

  return (
    <SelectTouchContext.Provider value={{ value, selectedLabel: selected?.label }}>
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerTrigger asChild disabled={disabled}>
          {trigger}
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader className='sr-only'>
            <DrawerTitle>Select an option</DrawerTitle>
          </DrawerHeader>
          <div className='flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain py-1'>
            {items.map(it => {
              const isSel = it.value === value
              return (
                <button
                  key={it.value}
                  type='button'
                  disabled={it.disabled}
                  className='flex w-full touch-manipulation items-center gap-3 px-4 py-3 text-left text-[15px] font-medium text-foreground transition-colors duration-80 active:bg-bg-active disabled:pointer-events-none disabled:opacity-50'
                  onClick={() => setValue(it.value)}
                >
                  <span className='flex-1'>{it.label}</span>
                  {isSel && (
                    <CheckIcon className='size-4.5 shrink-0 text-primary' strokeWidth={2.5} />
                  )}
                </button>
              )
            })}
          </div>
        </DrawerContent>
      </Drawer>
    </SelectTouchContext.Provider>
  )
}

const Select = (props: React.ComponentProps<typeof SelectPrimitive.Root>) => {
  const hoverless = useHoverless()
  // The parts below inherit this answer instead of re-reading the media query,
  // so a flip mid-flight can't leave a Radix SelectContent under a vaul sheet.
  return (
    <HoverlessVariantProvider value={hoverless}>
      {hoverless ? (
        <TouchSelect {...props} />
      ) : (
        <SelectPrimitive.Root data-slot='select' {...props} />
      )}
    </HoverlessVariantProvider>
  )
}

const SelectGroup = ({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Group>) => (
  <SelectPrimitive.Group
    data-slot='select-group'
    className={cn('scroll-my-0.5 p-0.5', className)}
    {...props}
  />
)

const SelectValue = ({
  placeholder,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Value>) => {
  const hoverless = useHoverlessVariant()
  const ctx = React.useContext(SelectTouchContext)
  if (hoverless && ctx) {
    const hasValue = ctx.selectedLabel != null && ctx.selectedLabel !== ''
    return (
      <span data-slot='select-value'>
        {hasValue ? ctx.selectedLabel : <span className='text-text-tertiary'>{placeholder}</span>}
      </span>
    )
  }
  return <SelectPrimitive.Value data-slot='select-value' placeholder={placeholder} {...props} />
}

const SelectTrigger = ({
  className,
  size = 'default',
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Trigger> & {
  size?: 'sm' | 'default'
}) => {
  const hoverless = useHoverlessVariant()
  if (hoverless) {
    return (
      <button
        type='button'
        data-slot='select-trigger'
        data-size={size}
        className={cn(TRIGGER_CLASSES, className)}
        {...(props as React.ButtonHTMLAttributes<HTMLButtonElement>)}
      >
        {children}
        <ChevronDownIcon className='pointer-events-none size-3.5 text-text-tertiary' />
      </button>
    )
  }
  return (
    <SelectPrimitive.Trigger
      data-slot='select-trigger'
      data-size={size}
      className={cn(TRIGGER_CLASSES, className)}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <ChevronDownIcon className='pointer-events-none size-3.5 text-text-tertiary' />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  )
}

const SelectContent = ({
  className,
  children,
  position = 'popper',
  align = 'start',
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Content>) => (
  <SelectPrimitive.Portal>
    <SelectPrimitive.Content
      data-slot='select-content'
      data-align-trigger={position === 'item-aligned'}
      className={cn(
        'relative z-50 max-h-(--radix-select-content-available-height) min-w-36 origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto overscroll-contain rounded-lg border border-border bg-popover text-popover-foreground shadow-sm duration-100 ease-(--ease-enter) data-[align-trigger=true]:animate-none data-[side=bottom]:slide-in-from-top-1 data-[side=left]:slide-in-from-right-1 data-[side=right]:slide-in-from-left-1 data-[side=top]:slide-in-from-bottom-1 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95',
        position === 'popper' &&
          'data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1',
        className
      )}
      position={position}
      align={align}
      {...props}
    >
      <SelectScrollUpButton />
      <SelectPrimitive.Viewport
        data-position={position}
        className={cn(
          'p-0.5 data-[position=popper]:h-(--radix-select-trigger-height) data-[position=popper]:w-full data-[position=popper]:min-w-(--radix-select-trigger-width)',
          position === 'popper' && ''
        )}
      >
        {children}
      </SelectPrimitive.Viewport>
      <SelectScrollDownButton />
    </SelectPrimitive.Content>
  </SelectPrimitive.Portal>
)

const SelectLabel = ({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Label>) => (
  <SelectPrimitive.Label
    data-slot='select-label'
    className={cn(
      'px-2 py-1 text-[11px] font-semibold tracking-[0.04em] text-text-tertiary uppercase',
      className
    )}
    {...props}
  />
)

const SelectItem = ({
  className,
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Item>) => (
  <SelectPrimitive.Item
    data-slot='select-item'
    className={cn(
      'relative flex w-full cursor-default items-center gap-1.5 rounded-[5px] py-1.5 pr-7 pl-2 text-[13px] outline-hidden transition-colors duration-75 select-none focus:bg-bg-hover data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*=size-])]:size-3.5 *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2 [@media(hover:none)]:py-2.5',
      className
    )}
    {...props}
  >
    <span className='pointer-events-none absolute right-1.5 flex size-4 items-center justify-center'>
      <SelectPrimitive.ItemIndicator>
        <CheckIcon className='pointer-events-none size-3.5 text-foreground' />
      </SelectPrimitive.ItemIndicator>
    </span>
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
  </SelectPrimitive.Item>
)

const SelectSeparator = ({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Separator>) => (
  <SelectPrimitive.Separator
    data-slot='select-separator'
    className={cn('pointer-events-none -mx-0.5 my-0.5 h-px bg-border-light', className)}
    {...props}
  />
)

const SelectScrollUpButton = ({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollUpButton>) => (
  <SelectPrimitive.ScrollUpButton
    data-slot='select-scroll-up-button'
    className={cn(
      "z-10 flex cursor-default items-center justify-center bg-popover py-0.5 [&_svg:not([class*='size-'])]:size-3.5",
      className
    )}
    {...props}
  >
    <ChevronUpIcon />
  </SelectPrimitive.ScrollUpButton>
)

const SelectScrollDownButton = ({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollDownButton>) => (
  <SelectPrimitive.ScrollDownButton
    data-slot='select-scroll-down-button'
    className={cn(
      "z-10 flex cursor-default items-center justify-center bg-popover py-0.5 [&_svg:not([class*='size-'])]:size-3.5",
      className
    )}
    {...props}
  >
    <ChevronDownIcon />
  </SelectPrimitive.ScrollDownButton>
)

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue
}
