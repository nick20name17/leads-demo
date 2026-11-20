import { cn } from '@/lib/utils'

const Skeleton = ({ className, style, ...props }: React.ComponentProps<'div'>) => {
  return (
    <div
      data-slot='skeleton'
      // 10%, not 6%: the pulse animates ELEMENT opacity, so whatever is set
      // here is multiplied by it — at 6% × 0.2 a skeleton bottomed out at
      // ~1% of the foreground, which on white is #fdfdfd and reads as an
      // empty pane rather than as loading. See the keyframes for the other
      // half of the same sum.
      className={cn('animate-skeleton-pulse rounded-md bg-foreground/10', className)}
      // The pulse comes from the class, so a caller's animationDelay staggers it.
      style={style}
      {...props}
    />
  )
}

export { Skeleton }
