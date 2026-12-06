import { describe, expect, test } from 'bun:test'
import { getGemInfo, getGemTypeKey, isGemItem } from '../src-ts/data/gem-info'

describe('getGemTypeKey', () => {
  test('reads the gem suffix and rejects empty, short, and non-gem codes', () => {
    expect(getGemTypeKey('gcr')).toBe('r')
    expect(getGemTypeKey('GCR')).toBe('r')
    expect(getGemTypeKey('')).toBeUndefined()
    expect(getGemTypeKey('r')).toBeUndefined()
    expect(getGemTypeKey('r01')).toBeUndefined()
  })
})

describe('getGemInfo', () => {
  test('returns the ruby table for a ruby code and nothing for a rune', () => {
    const ruby = getGemInfo('gcr')
    expect(ruby?.name).toBe('Ruby')
    expect(ruby?.effectsByQuality[0]?.quality).toBe('chipped')
    expect(getGemInfo('r01')).toBeUndefined()
  })
})

describe('isGemItem', () => {
  test('accepts a skull and rejects a rune', () => {
    expect(isGemItem('skz')).toBe(true)
    expect(isGemItem('r33')).toBe(false)
  })
})
