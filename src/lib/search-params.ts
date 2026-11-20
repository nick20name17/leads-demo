// TanStack Router JSON-parses each search value, so `?autoid=123` arrives as a
// number while `?autoid=00123` stays a string. validateSearch coercers normalize
// to the expected type and fall back to undefined instead of throwing.
export const asOptionalString = (value: unknown): string | undefined =>
  value == null ? undefined : String(value)

export const asOptionalInt = (value: unknown): number | undefined => {
  const parsed =
    typeof value === 'number' ? value : typeof value === 'string' ? Number.parseInt(value, 10) : NaN
  return Number.isFinite(parsed) ? Math.trunc(parsed) : undefined
}
