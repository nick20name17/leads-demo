import { useSyncExternalStore } from 'react'

import { DEMO_USERS, type DemoUser, currentUserId, onUserChange } from '@/demo/store'

/**
 * The demo's signed-in user. There is no sign-in: the sidebar switches
 * between a manager (sees every lead, Team and Setup) and a sales rep (sees
 * only their own leads).
 */
export const useAuth = (): { user: DemoUser } => {
  const id = useSyncExternalStore(onUserChange, currentUserId)
  return { user: DEMO_USERS.find(u => u.id === id) ?? DEMO_USERS[0]! }
}
