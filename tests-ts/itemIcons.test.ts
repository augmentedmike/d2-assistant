import { describe, expect, test } from 'bun:test'
import { classicItemIcon } from '../src-ts/itemIcons'

describe('classicItemIcon', () => {
  test('maps classic item codes case-insensitively and returns null for unknown codes', () => {
    expect(classicItemIcon('skz')).toBe('/item-icons/skz.png')
    expect(classicItemIcon('SKZ')).toBe('/item-icons/skz.png')
    expect(classicItemIcon('nope')).toBeNull()
  })

  test('selects charm icon variants by variable graphic id', () => {
    expect(classicItemIcon('cm1', 0)).toBe('/item-icons/ch1.png')
    expect(classicItemIcon('CM1', 1)).toBe('/item-icons/ch4.png')
    expect(classicItemIcon('cm1', 2)).toBe('/item-icons/ch7.png')
  })

  test('falls back to the first charm variant for missing, out-of-range, or fractional ids', () => {
    expect(classicItemIcon('cm1')).toBe('/item-icons/ch1.png')
    expect(classicItemIcon('cm1', 99)).toBe('/item-icons/ch1.png')
    expect(classicItemIcon('cm1', 1.5)).toBe('/item-icons/ch1.png')
  })
})
