import { cn } from '@/lib/utils'

interface PageEmptyProps {
  // Wide enough for both raw lucide icons and the ds icon wrappers (IC);
  // wrappers ignore strokeWidth (they render at lucide's default stroke).
  icon: React.ComponentType<{ className?: string; strokeWidth?: number | string }>
  iconClassName?: string
  title: string
  description?: string
  action?: React.ReactNode
  compact?: boolean
}

/**
 * Unified empty state component for pages and sections.
 * `compact` uses smaller padding for inline/section empty states.
 */
export const PageEmpty = ({
  icon: Icon,
  iconClassName,
  title,
  description,
  action,
  compact
}: PageEmptyProps) => {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center',
        // Non-compact fills its parent's height and centers, so full-page empty
        // states sit dead-center like the bespoke ones. `min-h-full` needs a
        // parent with a resolved height (a flex-1 / scroll region) — which is
        // where these render. Compact stays inline for in-section empties.
        compact ? 'py-12' : 'min-h-full px-6 py-12'
      )}
    >
      <div
        className={cn(
          'mb-3 flex items-center justify-center rounded-[10px]',
          compact ? 'size-9' : 'size-10',
          iconClassName ?? 'bg-primary/8 text-primary dark:bg-primary/15'
        )}
      >
        <Icon className={compact ? 'size-4.5' : 'size-5'} strokeWidth={1.75} />
      </div>
      <h3
        className={cn(
          'font-semibold tracking-[-0.01em] text-foreground',
          compact ? 'text-[13px]' : 'text-[14px]'
        )}
      >
        {title}
      </h3>
      {description && (
        <p className='mt-0.5 max-w-70 text-[13px] leading-snug text-pretty text-text-tertiary'>
          {description}
        </p>
      )}
      {action && <div className='mt-3'>{action}</div>}
    </div>
  )
}
