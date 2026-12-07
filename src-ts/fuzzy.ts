/**
 * Score a fuzzy match of `query` against `text`.
 *
 * Returns null when the query characters cannot be found in order. Contiguous
 * matches and matches at word starts score higher so "cap" ranks "Cap" above
 * "War Cap". An empty query matches everything with score 0.
 */
export function fuzzyScore(text: string, query: string): number | null {
  const haystack = text.toLowerCase()
  const needle = query.toLowerCase().trim()
  if (!needle) return 0

  const direct = haystack.indexOf(needle)
  if (direct >= 0) {
    const wordStart = direct === 0 || haystack[direct - 1] === ' '
    return 100 - Math.min(direct, 50) + needle.length * 2 + (wordStart ? 25 : 0)
  }

  let score = 0
  let position = 0
  let previous = -2
  for (const char of needle) {
    if (char === ' ') continue
    const found = haystack.indexOf(char, position)
    if (found < 0) return null
    score += found === previous + 1 ? 5 : 1
    if (found === 0 || haystack[found - 1] === ' ') score += 3
    previous = found
    position = found + 1
  }
  return score
}

/**
 * Fuzzy-filter and rank `items` by `toText`. An empty query preserves the
 * caller's order; matches are ranked by score and ties keep their input order.
 */
export function fuzzyFilter<T>(items: T[], query: string, toText: (item: T) => string): T[] {
  const trimmed = query.trim()
  if (!trimmed) return [...items]
  return items
    .map((item, index) => ({ item, index, score: fuzzyScore(toText(item), trimmed) }))
    .filter((entry): entry is { item: T; index: number; score: number } => entry.score !== null)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ item }) => item)
}
