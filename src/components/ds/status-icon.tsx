interface StatusIconProps {
  color?: string
  size?: number
  className?: string
}

/**
 * Simple filled circle status icon — color conveys the status.
 *
 * Falls back to `currentColor` rather than a fixed grey: with no `color` the
 * dot takes the surrounding text colour, so hover, selected and disabled states
 * come from CSS on the parent instead of a second colour threaded through
 * every call site.
 */
export function StatusIcon({ color, size = 14, className }: StatusIconProps) {
  const c = color || 'currentColor'

  return (
    <svg width={size} height={size} viewBox='0 0 16 16' fill='none' className={className}>
      <circle cx='8' cy='8' r='6.5' stroke={c} strokeWidth='1.5' />
      <circle cx='8' cy='8' r='4' fill={c} />
    </svg>
  )
}
