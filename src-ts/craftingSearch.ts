import type { CraftBase } from './lib/tauri'
import { fuzzyFilter } from './fuzzy'

/**
 * Fuzzy-search craftable bases by name or item code.
 *
 * An empty query returns every base sorted by name. Results are ordered by
 * score, with name matches outranking code matches.
 */
export function searchCraftBases(bases: CraftBase[], query: string, limit = 1000): CraftBase[] {
  if (!query.trim()) {
    return [...bases].sort((a, b) => a.name.localeCompare(b.name)).slice(0, limit)
  }
  return fuzzyFilter(bases, query, (base) => `${base.name} ${base.code}`).slice(0, limit)
}
