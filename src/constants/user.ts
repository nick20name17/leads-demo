export const USER_ROLES = {
  superadmin: 'superadmin',
  admin: 'admin',
  sale: 'sale',
  manager: 'manager',
  driver: 'driver',
  receiver: 'receiver',
  shipping: 'shipping'
} as const

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES]

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  [USER_ROLES.superadmin]: 'Super Admin',
  [USER_ROLES.admin]: 'Admin',
  [USER_ROLES.sale]: 'Sale',
  [USER_ROLES.manager]: 'Manager',
  [USER_ROLES.driver]: 'Driver',
  [USER_ROLES.receiver]: 'Receiver',
  [USER_ROLES.shipping]: 'Shipping'
}

export const getUserRoleLabel = (role: UserRole): string => USER_ROLE_LABELS[role] ?? role

export const isSuperAdmin = (role: UserRole): boolean => role === USER_ROLES.superadmin

export const isAdmin = (role: UserRole): boolean =>
  role === USER_ROLES.admin || role === USER_ROLES.superadmin

/** Manager and up — the roles that may change a customer's account data. */
export const isManager = (role: UserRole): boolean => role === USER_ROLES.manager || isAdmin(role)

/**
 * The storefront catalog is switched off for the active project.
 *
 * Fail-open: only an explicit false closes the module — never a payload that
 * predates the field, a /me that has not landed yet, or a missing user. The
 * nav, the catalog pages and the route warm-ups all read this one predicate.
 */
export const isCatalogDisabled = (user: { catalog_enabled?: boolean } | null | undefined) =>
  user?.catalog_enabled === false

/**
 * Delivery drivers — the least-privileged role. They see only their own
 * delivery stops, so every other surface must gate them OUT explicitly.
 * The backend enforces this in IsProjectMember; this is the UI mirror,
 * never the security boundary.
 */
export const isDriver = (role: UserRole): boolean => role === USER_ROLES.driver

/**
 * Warehouse staff who receive purchase orders. Restricted like drivers —
 * receiving is their only surface, enforced on the server by the
 * IsProjectMember exclusion. This is the UI mirror, not the boundary.
 */
export const isReceiver = (role: UserRole): boolean => role === USER_ROLES.receiver

/**
 * Shipping-department staff. NOT restricted the way drivers and receivers
 * are — they work the same order and pick-list screens as everyone else.
 * What they lack is money, and that is not a role question: read
 * `user.can_see_prices` (see usePricesVisible) so the same switch works for
 * a non-shipping user whose prices were turned off.
 */
export const isShipping = (role: UserRole): boolean => role === USER_ROLES.shipping

/** Roles that can be assigned from the user-management UI. */
export const ASSIGNABLE_USER_ROLES: UserRole[] = [
  USER_ROLES.superadmin,
  USER_ROLES.admin,
  USER_ROLES.manager,
  USER_ROLES.sale,
  USER_ROLES.shipping,
  USER_ROLES.driver,
  USER_ROLES.receiver
]

/**
 * The single page a restricted role is allowed to see, or null for the
 * normal roles. Drivers and receivers are excluded from IsProjectMember on
 * the server, so every other route 403s — routing them here keeps the app
 * coherent instead of showing an empty shell of failed requests.
 */
export const restrictedRoleHome = (role: UserRole | undefined): string | null => {
  if (!role) return null
  if (isDriver(role)) return '/my-deliveries'
  if (isReceiver(role)) return '/receiving'
  return null
}
