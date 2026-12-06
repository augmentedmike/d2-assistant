import { describe, expect, test } from 'bun:test'
import { getSkillEffectValues } from '../src-ts/skillMechanics'

describe('getSkillEffectValues', () => {
  test('returns no effects when the rank is below 1 or the skill id is unknown', () => {
    expect(getSkillEffectValues(17, 0, [], [])).toEqual([])
    expect(getSkillEffectValues(17, -1, [], [])).toEqual([])
    expect(getSkillEffectValues(99999, 1, [], [])).toEqual([])
  })

  test('scales Slow Missiles with the classic lnXY table and drops empty formulas', () => {
    const rankOne = getSkillEffectValues(17, 1, [], [])
    expect(rankOne).toEqual([
      { label: 'Radius:', value: '20' },
      { label: 'Ranged attacks slowed to percent', value: '33' },
      { label: 'Duration:', value: '300' },
    ])

    const rankTwo = getSkillEffectValues(17, 2, [], [])
    expect(rankTwo.map((effect) => effect.value)).toEqual(['20', '33', '450'])
  })

  test('adds Shiver Armor and Chilling Armor points into Frozen Armor synergies', () => {
    const classSkills = [{ id: 50 }, { id: 60 }]
    const effects = getSkillEffectValues(40, 1, [2, 1], classSkills)

    expect(effects).toEqual([
      { label: 'Freezes for', value: '34.5' },
      { label: 'Duration:', value: '3750' },
      { label: 'Defense Bonus: percent', value: '30' },
    ])
  })

  test('drops an unparsable Feral Rage formula and shows the two-sided life steal range', () => {
    const effects = getSkillEffectValues(232, 1, [], [])

    expect(effects).toEqual([
      { label: 'Damage: percent', value: '50' },
      { label: 'Life Steal: percent', value: '4–12' },
      { label: 'Walk/Run Speed: percent', value: '19–34.32' },
    ])
  })

  test('treats a listed synergy with no allocated points as zero', () => {
    const effects = getSkillEffectValues(40, 1, [], [{ id: 50 }, { id: 60 }])

    expect(effects).toEqual([
      { label: 'Freezes for', value: '30' },
      { label: 'Duration:', value: '3000' },
      { label: 'Defense Bonus: percent', value: '30' },
    ])
  })

  test('clamps min() formulas at both ends (Multiple Shot, params 2 and 1)', () => {
    expect(getSkillEffectValues(12, 1, [], [])).toEqual([{ label: 'arrows', value: '2' }])
    expect(getSkillEffectValues(12, 30, [], [])).toEqual([{ label: 'arrows', value: '24' }])
  })

  test('uses min() with a literal cap on Raven at low and high ranks', () => {
    expect(getSkillEffectValues(221, 3, [], [])).toEqual([
      { label: 'Ravens:', value: '3' },
      { label: 'hits', value: '14' },
    ])
    expect(getSkillEffectValues(221, 7, [], [])).toEqual([
      { label: 'Ravens:', value: '5' },
      { label: 'hits', value: '18' },
    ])
  })

  test('applies unary minus to a min() formula (Cloak of Shadows)', () => {
    expect(getSkillEffectValues(264, 1, [], [])).toEqual([
      { label: 'Enemy Defense: percent', value: '-15' },
      { label: 'Defense Bonus: percent', value: '10' },
      { label: 'Duration:', value: '200' },
    ])
    expect(getSkillEffectValues(264, 2, [], [])).toEqual([
      { label: 'Enemy Defense: percent', value: '-18' },
      { label: 'Defense Bonus: percent', value: '13' },
      { label: 'Duration:', value: '225' },
    ])
  })
})
