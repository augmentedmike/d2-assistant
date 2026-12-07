import { describe, expect, test } from 'bun:test'
import { fuzzyFilter, fuzzyScore } from '../src-ts/fuzzy'

describe('fuzzyScore', () => {
  test('matches case-insensitively and rejects characters that are absent', () => {
    expect(fuzzyScore('Crystal Sword', 'crystal')).not.toBeNull()
    expect(fuzzyScore('Crystal Sword', 'CRYSTAL')).not.toBeNull()
    expect(fuzzyScore('Crystal Sword', 'xyz')).toBeNull()
  })

  test('prefers contiguous and word-start matches over scattered ones', () => {
    const contiguous = fuzzyScore('Crystal Sword', 'crystal')!
    const scattered = fuzzyScore('Crystal Sword', 'csl')!
    expect(contiguous).toBeGreaterThan(scattered)
    expect(fuzzyScore('Grand Matron Bow', 'gmb')).not.toBeNull()
    expect(fuzzyScore('Grand Matron Bow', 'matron bow')).not.toBeNull()
  })

  test('treats an empty query as a match', () => {
    expect(fuzzyScore('Cap', '')).not.toBeNull()
  })
})

describe('fuzzyFilter', () => {
  const items = ['Cap', 'War Cap', 'Crown', 'Crystal Sword']

  test('an empty query preserves the input order', () => {
    expect(fuzzyFilter(items, '  ', (item) => item)).toEqual(items)
  })

  test('ranks better matches first and keeps input order for ties', () => {
    expect(fuzzyFilter(items, 'cap', (item) => item)).toEqual(['Cap', 'War Cap'])
    expect(fuzzyFilter(items, 'cr', (item) => item)).toEqual(['Crown', 'Crystal Sword'])
  })

  test('returns nothing when the query cannot be matched', () => {
    expect(fuzzyFilter(items, 'zzz', (item) => item)).toEqual([])
  })

  test('matches against the mapped text, not the item itself', () => {
    const entries = [
      { name: 'Sword', code: 'crs' },
      { name: 'Axe', code: 'axe' },
    ]
    expect(fuzzyFilter(entries, 'crs', (entry) => `${entry.name} ${entry.code}`)).toEqual([
      { name: 'Sword', code: 'crs' },
    ])
  })
})
