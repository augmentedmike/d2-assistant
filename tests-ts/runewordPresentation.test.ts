import { describe, expect, test } from 'bun:test'
import catalog from '../src-ts/data/runewords.json'
import { matchesRecipeLevel, runewordPreview, type Recipe } from '../src-ts/runewordPresentation'

describe('runewordPreview', () => {
  test('shows the input base constraints, exact rune order, and resulting recipe effects', () => {
    const stealth = (catalog as Recipe[]).find((recipe) => recipe.id === 'stealth-1.07')
    expect(stealth).toBeDefined()
    const preview = runewordPreview(stealth!)

    expect(preview.before).toMatchObject({ sockets: 2, bases: ['Body Armor'] })
    expect(preview.insertionOrder).toEqual([
      { socket: 1, rune: 'Tal' },
      { socket: 2, rune: 'Eth' },
    ])
    expect(preview.after.name).toBe('Stealth')
    expect(preview.after.requiredLevel).toBe(17)
    expect(preview.after.effects).toContain('25% Faster Cast Rate')
  })
})

describe('matchesRecipeLevel', () => {
  const stealth = (catalog as Recipe[]).find((recipe) => recipe.id === 'stealth-1.07')!

  test('passes when no bounds are set', () => {
    expect(matchesRecipeLevel(stealth, '', '')).toBe(true)
  })

  test('filters by minimum and maximum required level', () => {
    expect(matchesRecipeLevel(stealth, '17', '')).toBe(true)
    expect(matchesRecipeLevel(stealth, '18', '')).toBe(false)
    expect(matchesRecipeLevel(stealth, '', '17')).toBe(true)
    expect(matchesRecipeLevel(stealth, '', '16')).toBe(false)
    expect(matchesRecipeLevel(stealth, '10', '20')).toBe(true)
    expect(matchesRecipeLevel(stealth, '10', '16')).toBe(false)
  })
})
