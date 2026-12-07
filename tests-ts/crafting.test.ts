import { describe, expect, test } from 'bun:test'
import { searchCraftBases } from '../src-ts/craftingSearch'
import type { CraftBase } from '../src-ts/lib/tauri'

const base = (code: string, name: string, itemType = 'Armor', maxSockets = 2): CraftBase => ({
  code,
  name,
  item_type: itemType,
  max_sockets: maxSockets,
  level_req: 1,
})

const bases = [
  base('cap', 'Cap'),
  base('xap', 'War Cap'),
  base('bhm', 'Bone Helm'),
  base('crn', 'Crown'),
  base('pa1', 'Targe'),
  base('crs', 'Crystal Sword', 'Weapon'),
  base('amc', 'Grand Matron Bow', 'Weapon'),
]

describe('searchCraftBases', () => {
  test('returns every base for an empty query, sorted by name', () => {
    expect(searchCraftBases(bases, '').map((entry) => entry.name)).toEqual([
      'Bone Helm',
      'Cap',
      'Crown',
      'Crystal Sword',
      'Grand Matron Bow',
      'Targe',
      'War Cap',
    ])
  })

  test('ranks prefix matches above scattered matches', () => {
    const names = searchCraftBases(bases, 'cap').map((entry) => entry.name)
    expect(names[0]).toBe('Cap')
    expect(names).toContain('War Cap')
  })

  test('matches item codes as well as names', () => {
    expect(searchCraftBases(bases, 'pa1')[0].name).toBe('Targe')
    expect(searchCraftBases(bases, 'crystal sword')[0].name).toBe('Crystal Sword')
  })

  test('respects the result limit and returns no matches for gibberish', () => {
    expect(searchCraftBases(bases, '', 2)).toHaveLength(2)
    expect(searchCraftBases(bases, 'zzzz')).toEqual([])
  })

  test('does not hide later bases behind an implicit cap', () => {
    const many = Array.from({ length: 80 }, (_, index) => base(`c${index}`, `Base ${index}`))
    expect(searchCraftBases(many, '')).toHaveLength(80)
    expect(searchCraftBases(many, 'base').length).toBeGreaterThan(60)
  })
})
