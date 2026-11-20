import { cn } from '@/lib/utils'

const AVATAR_COLORS = ['#007AFF', '#FF9500', '#34C759', '#FF3B30', '#AF52DE', '#5856D6']

interface InitialsAvatarProps {
  /** Two-letter initials (e.g. "JD") */
  initials: string
  /** Size in pixels. Default 24 */
  size?: number
  className?: string
}

/**
 * Deterministic color avatar per DESIGN_SYSTEM.md:
 * - Hash from charCode(0) + charCode(1) mod 6 into 6-color palette
 * - White text, fontSize = size * 0.42, fontWeight 600
 * - Common sizes: 16 (mobile inline), 18 (table row), 20 (detail field), 24 (default)
 */
export function InitialsAvatar({ initials, size = 24, className }: InitialsAvatarProps) {
  const chars = Array.from(initials || '?').slice(0, 2)
  const hash = chars.length ? (chars[0]?.codePointAt(0) ?? 0) + (chars[1]?.codePointAt(0) ?? 0) : 0
  const bg = AVATAR_COLORS[hash % AVATAR_COLORS.length] ?? AVATAR_COLORS[0]

  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full leading-none font-semibold tracking-[-0.02em] text-white',
        className
      )}
      style={{ width: size, height: size, backgroundColor: bg, fontSize: size * 0.42 }}
    >
      {chars.join('').toUpperCase()}
    </div>
  )
}
