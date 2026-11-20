export const arrayMove = <T>(array: T[], from: number, to: number): T[] => {
  const next = array.slice()
  const [moved] = next.splice(from, 1)
  if (moved !== undefined) next.splice(to, 0, moved)
  return next
}

export const cycle = <T>(items: readonly T[], index: number): T => {
  const len = items.length
  const item = items[((index % len) + len) % len]
  if (item === undefined) throw new Error('cycle: empty array')
  return item
}

/**
 * Pairs each row with a key derived from its own content, for the lists EBMS
 * hands back with no id on the rows (batch lines, stop lines, push lines).
 * A byte-identical repeat is legal in that data, so the second one onwards
 * gets a counter — unique without falling back to the array index, which
 * would hand React state to the wrong row the moment a list changes.
 */
export const withContentKeys = <T>(rows: readonly T[], content: (row: T) => string) => {
  const seen = new Map<string, number>()
  return rows.map(row => {
    const base = content(row)
    const count = (seen.get(base) ?? 0) + 1
    seen.set(base, count)
    return { key: count === 1 ? base : `${base}#${count}`, row }
  })
}
