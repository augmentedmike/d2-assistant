import { describe, expect, test } from 'bun:test'
import { canonicalAffixLabel, canonicalAffixLabels } from '../src-ts/data/canonical-affixes'

describe('canonicalAffixLabel', () => {
  test('returns the first canonical label for a known stat id', () => {
    expect(canonicalAffixLabel('lifedrainmindam')).toBe('Life Steal')
    expect(canonicalAffixLabel('fireresist')).toBe('Fire resistance')
  })

  test('returns undefined for an unknown stat id', () => {
    expect(canonicalAffixLabel('not_a_real_stat')).toBeUndefined()
  })
})

describe('canonicalAffixLabels', () => {
  test('returns unique labels sorted alphabetically', () => {
    const labels = canonicalAffixLabels()

    expect(labels).toContain('Skull')
    expect(labels.filter((label) => label === 'Life Steal')).toHaveLength(1)
    expect(labels).toEqual([...new Set(labels)].sort((a, b) => a.localeCompare(b)))
  })
})
