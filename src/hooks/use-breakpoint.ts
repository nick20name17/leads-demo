import { useEffect, useState } from 'react'

export type Breakpoint = 'mobile' | 'tablet' | 'desktop'

function getBreakpoint(): Breakpoint {
  const w = window.innerWidth
  if (w < 580) return 'mobile'
  if (w < 860) return 'tablet'
  return 'desktop'
}

export function useBreakpoint(): Breakpoint {
  const [bp, setBp] = useState<Breakpoint>(getBreakpoint)

  useEffect(() => {
    const check = () => setBp(getBreakpoint())
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  return bp
}

export const useIsMobile = () => useBreakpoint() === 'mobile'

// True while the viewport is narrower than `maxWidth`. Used for the app sidebar,
// which overlays (rather than holding a 256px rail) below its own threshold —
// distinct from the content `mobile` breakpoint above.
export function useIsBelow(maxWidth: number): boolean {
  const [below, setBelow] = useState(() =>
    typeof window === 'undefined' ? false : window.innerWidth < maxWidth
  )

  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${maxWidth - 1}px)`)
    const update = () => setBelow(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [maxWidth])

  return below
}
