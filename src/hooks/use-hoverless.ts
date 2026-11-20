import * as React from 'react'

// Two things make a surface "compact": a primary pointer that can't hover (a
// touch device), or a phone-width viewport (below Tailwind's `sm`, the same
// line ui/dialog's footer already uses for full-width phone CTAs). Either one
// alone used to be the wrong signal on its own — a narrowed desktop browser
// or a phone emulator without touch reports `hover: hover`, so the phone
// launcher (keyed on width) showed up while every dialog and popover stayed a
// desktop modal beside it (2026-09-02, search and notifications screenshots).
const HOVER_QUERY = '(hover: none)'
const PHONE_QUERY = '(max-width: 639px)'

// One MediaQueryList per query for the whole app, read live through
// useSyncExternalStore. The previous version kept a useState copy per
// component, so a mid-flight flip (device-toolbar toggle, a tablet gaining/
// losing a mouse) left components that remounted during the change reading the
// NEW value while their still-unrendered parents held the OLD one — a Radix
// `DialogContent` under a vaul `Drawer` root, which throws "`DialogPortal` must
// be used within `Dialog`" and takes the page down. A single store cannot
// disagree with itself.
const lists = new Map<string, MediaQueryList>()

const getMql = (query: string) => {
  // matchMedia is missing in some test environments; treat that as "can hover".
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return null
  let list = lists.get(query)
  if (!list) {
    list = window.matchMedia(query)
    lists.set(query, list)
  }
  return list
}

const subscribe = (onStoreChange: () => void) => {
  const unsubscribes = [HOVER_QUERY, PHONE_QUERY].map(query => {
    const list = getMql(query)
    if (!list) return () => {}
    list.addEventListener('change', onStoreChange)
    return () => list.removeEventListener('change', onStoreChange)
  })
  return () => unsubscribes.forEach(unsubscribe => unsubscribe())
}

const getSnapshot = () =>
  (getMql(HOVER_QUERY)?.matches ?? false) || (getMql(PHONE_QUERY)?.matches ?? false)

const getServerSnapshot = () => false

// True on touch devices and on phone-width viewports. Drives the compact
// fallbacks: tooltips open on tap, dialogs, selects and dropdown menus become
// bottom drawers.
export function useHoverless(): boolean {
  return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

// Set by an adaptive root (ui/dialog, ui/alert-dialog, ui/select) so its own
// parts follow the variant THAT ROOT rendered with, instead of each part asking
// the media query again. Mixing a Radix part into a vaul root (or the reverse)
// is a hard crash, not a cosmetic glitch, so the decision has to be made once
// per surface and inherited.
const HoverlessVariantContext = React.createContext<boolean | undefined>(undefined)

export const HoverlessVariantProvider = HoverlessVariantContext.Provider

/** The variant of the enclosing adaptive root; the live media query outside one. */
export function useHoverlessVariant(): boolean {
  const fromRoot = React.useContext(HoverlessVariantContext)
  const live = useHoverless()
  return fromRoot ?? live
}
