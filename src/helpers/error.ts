import { isAxiosError } from 'axios'

export const FALLBACK_ERROR_MESSAGE = 'Something went wrong'

/**
 * The reason the SERVER gave, or null when it gave none. Null is the signal
 * that matters: a network failure or an HTML 500 has no server-authored text,
 * and callers that would otherwise show a raw "Request failed with status
 * code 400" should fall back to their own wording instead.
 */
export const getServerErrorMessage = (error: unknown): string | null => {
  if (!isAxiosError(error)) return null
  const data = error.response?.data

  if (typeof data?.detail === 'string') return data.detail

  // Hand-rolled backend views (draft orders, uploads, ...) use {"error": "..."}.
  if (typeof data?.error === 'string') return data.error

  if (typeof data?.message === 'string') return data.message

  if (Array.isArray(data?.non_field_errors)) {
    return data.non_field_errors.join(', ')
  }

  if (typeof data === 'object' && data !== null) {
    const messages: string[] = []
    for (const [key, v] of Object.entries(data)) {
      if (Array.isArray(v)) messages.push(`${key}: ${(v as string[]).join(', ')}`)
    }
    if (messages.length) return messages.join('; ')
  }

  return null
}

export const getErrorMessage = (error: unknown): string => {
  const server = getServerErrorMessage(error)
  if (server) return server

  if (error instanceof Error && error.message) {
    return error.message
  }

  if (typeof error === 'string') {
    return error
  }

  return FALLBACK_ERROR_MESSAGE
}

/** A mirror failure that fixes itself: the ERP's product table is mid-swap.
 *
 * Whiffletree's Azure database rebuilds INVENTRY by loading INVENTRY_temp and
 * swapping it in, and the window is minutes, not the second the default retry
 * covers — measured 2026-08-26, when a probe found the table absent and the
 * same probe found 5 704 rows a few minutes later. So this is the one error
 * worth waiting out rather than reporting and giving up on.
 */
export const isProductTableUnavailable = (error: unknown): boolean =>
  isAxiosError(error) &&
  error.response?.status === 503 &&
  (error.response?.data as { error_code?: string } | undefined)?.error_code ===
    'PRODUCT_TABLE_UNAVAILABLE'

/** How many categories a refused catalog import would have replaced, or null
 * when the failure was something else.
 *
 * The import deletes the whole storefront catalog before rebuilding it, so the
 * server refuses with 409 `CATALOG_NOT_EMPTY` until the caller says yes. The
 * count is the number the confirmation has to show: "this replaces your
 * catalog" means nothing until you know how big it is. */
export const getCatalogNotEmptyCount = (error: unknown): number | null => {
  if (!isAxiosError(error) || error.response?.status !== 409) return null
  const data = error.response?.data as { error_code?: string; categories?: number } | undefined
  if (data?.error_code !== 'CATALOG_NOT_EMPTY') return null
  return typeof data.categories === 'number' ? data.categories : 0
}
