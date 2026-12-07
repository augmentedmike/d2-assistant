import { describe, expect, test } from 'bun:test'
import type { BankItem, CharacterListing } from '../src-ts/lib/tauri'
import { bankItemDetails, filterBankItems, formatStoredProperty, itemCompatibility, matchesAffixFilterTerm, matchesAffixText, matchesSkillGrant, normalizeAffixName, validateGoldDrafts } from '../src-ts/bankItemPresentation'
import { canonicalAffixLabels } from '../src-ts/data/canonical-affixes'

const makeItem = (updates: Partial<BankItem> = {}): BankItem => ({
  id: 1,
  base_item: 'Crystal Sword',
  affixes_json: JSON.stringify([
    'Type: Weapon',
    'D2 item code: crs',
    'Rarity: Normal',
    'Identified',
    'Ethereal',
    'Original item record retained for transfer',
    '+3 to Fire Skills',
  ]),
  level_req: 25,
  class_req: 'Any',
  sockets: 4,
  icon_path: null,
  source_character: 'Test',
  banked_at: 1,
  updated_at: 1,
  has_item_data: true,
  transferred_to: null,
  ...updates,
})

const makeCharacter = (updates: Partial<CharacterListing> = {}): CharacterListing => ({
  path: '/saves/hero.d2s',
  name: 'Hero',
  class: 'Amazon',
  level: 30,
  file_size: 100,
  modified: 1,
  backup_warning: null,
  ...updates,
})

describe('bankItemDetails', () => {
  test('separates display metadata from actual item properties', () => {
    const details = bankItemDetails(makeItem())
    expect(details.type).toBe('Weapon')
    expect(details.rarity).toBe('Normal')
    expect(details.iconPath).toBe('/item-icons/crs.png')
    expect(details.properties).toEqual(['+3 to Fire Skills'])
    expect(details.attributes).toEqual([
      { label: 'Level req.', value: '25' },
      { label: 'Class req.', value: 'Any' },
      { label: 'Sockets', value: '4' },
    ])
  })

  test('uses a supplied item icon path before the classic item mapping', () => {
    expect(bankItemDetails(makeItem({ icon_path: '/custom/icon.png' })).iconPath).toBe('/custom/icon.png')
  })

  test('does not show sockets for gems or zero socket counts', () => {
    const gem = bankItemDetails(makeItem({
      affixes_json: '["Type: Gem", "Rarity: Normal"]',
      sockets: 3,
      class_req: 'Unknown',
      level_req: -1,
    }))
    expect(gem.attributes).toEqual([{ label: 'Level req.', value: 'Unknown' }])

    const unsocketed = bankItemDetails(makeItem({ sockets: 0 }))
    expect(unsocketed.attributes.some(({ label }) => label === 'Sockets')).toBe(false)
  })

  test('magic items with level_req -1 show Unknown level requirement', () => {
    const magicAmulet = bankItemDetails(makeItem({
      base_item: 'Amulet',
      affixes_json: JSON.stringify([
        'Type: Jewelry',
        'D2 item code: amu',
        'Rarity: Magic',
        'Identified',
        'Item Faster Cast Rate +10',
      ]),
      level_req: -1,
      class_req: 'Any',
    }))
    expect(magicAmulet.attributes.find(({ label }) => label === 'Level req.')?.value).toBe('Unknown')

    const magicRing = bankItemDetails(makeItem({
      base_item: 'Ring',
      affixes_json: JSON.stringify([
        'Type: Jewelry',
        'D2 item code: rin',
        'Rarity: Magic',
        'Identified',
        'Fire Resistance +10',
      ]),
      level_req: -1,
      class_req: 'Any',
    }))
    expect(magicRing.attributes.find(({ label }) => label === 'Level req.')?.value).toBe('Unknown')
  })

  test('handles malformed metadata without throwing', () => {
    const details = bankItemDetails(makeItem({ affixes_json: '{invalid' }))
    expect(details.type).toBe('Uncategorized')
    expect(details.rarity).toBe('Unknown')
    expect(details.properties).toEqual([])
  })
})

describe('normalizeAffixName', () => {
  test('strips trailing numeric values from affix strings', () => {
    expect(normalizeAffixName('Fire resistance +20')).toBe('Fire resistance')
    expect(normalizeAffixName('Lightning resistance +15')).toBe('Lightning resistance')
    expect(normalizeAffixName('Cold resistance -5')).toBe('Cold resistance')
    expect(normalizeAffixName('Item Faster Cast Rate +10')).toBe('Item Faster Cast Rate')
  })

  test('strips layer suffixes', () => {
    expect(normalizeAffixName('Fire resistance +20 (layer 1)')).toBe('Fire resistance')
    expect(normalizeAffixName('Lightning resistance +15 (layer 3)')).toBe('Lightning resistance')
  })

  test('passes through value-less affixes unchanged', () => {
    expect(normalizeAffixName('Fire Absorb')).toBe('Fire Absorb')
    expect(normalizeAffixName('Indestructible')).toBe('Indestructible')
    expect(normalizeAffixName('Cannot Be Frozen')).toBe('Cannot Be Frozen')
  })

  test('trims whitespace', () => {
    expect(normalizeAffixName('  Fire resistance +20  ')).toBe('Fire resistance')
  })
})

describe('itemCompatibility', () => {
  test('distinguishes known usable, unmet, and unknown requirements', () => {
    expect(itemCompatibility(makeItem(), makeCharacter())).toBe('usable')
    expect(itemCompatibility(makeItem({ level_req: 31 }), makeCharacter())).toBe('unusable')
    expect(itemCompatibility(makeItem({ class_req: 'Sorceress' }), makeCharacter())).toBe('unusable')
    expect(itemCompatibility(makeItem({ level_req: -1 }), makeCharacter())).toBe('unknown')
    expect(itemCompatibility(makeItem({ class_req: 'Unknown' }), makeCharacter())).toBe('unknown')
    expect(itemCompatibility(makeItem(), undefined)).toBe('unknown')
  })
})

describe('filterBankItems', () => {
  const sword = makeItem()
  const transferredGem = makeItem({
    id: 2,
    base_item: 'Ruby',
    affixes_json: '["Type: Gem", "Rarity: Magic"]',
    class_req: 'Unknown',
    level_req: -1,
    sockets: 0,
    transferred_to: 'Hero',
  })
  const items = [sword, transferredGem]
  const details = new Map(items.map((item) => [item.id, bankItemDetails(item)]))
  const emptyFilters = {
    search: '', type: '', class: '', rarity: '', transfer: 'all' as const,
    compatibility: 'all' as const, minLevel: '', maxLevel: '', sockets: '',
  }

  test('combines search, type, transfer, compatibility and level filters', () => {
    expect(filterBankItems(items, details, {
      ...emptyFilters,
      search: 'fire skills',
      type: 'Weapon',
      transfer: 'available',
      compatibility: 'usable',
      minLevel: '20',
      maxLevel: '30',
    }, makeCharacter())).toEqual([sword])
  })

  test('filters transferred items and ignores unknown levels in level ranges', () => {
    expect(filterBankItems(items, details, {
      ...emptyFilters,
      transfer: 'transferred',
      minLevel: '1',
    }, undefined)).toEqual([])
  })

  test('matches three-letter rune names while typing', () => {
    const unrelatedSword = makeItem()
    const runes = [
      makeItem({ id: 3, base_item: 'Tir Rune', affixes_json: '["Type: Rune", "D2 item code: r03", "Rarity: Normal"]' }),
      makeItem({ id: 4, base_item: 'Tal Rune', affixes_json: '["Type: Rune", "D2 item code: r07", "Rarity: Normal"]' }),
      makeItem({ id: 5, base_item: 'Eth Rune', affixes_json: '["Type: Rune", "D2 item code: r05", "Rarity: Normal"]' }),
    ]
    const searchableItems = [unrelatedSword, ...runes]
    const runeDetails = new Map(searchableItems.map((item) => [item.id, bankItemDetails(item)]))

    for (const [query, expected] of [['tir', 'Tir Rune'], ['tal', 'Tal Rune'], ['eth', 'Eth Rune']]) {
      expect(filterBankItems(searchableItems, runeDetails, { ...emptyFilters, search: query }, undefined).map((item) => item.base_item)).toEqual([expected])
    }
    expect(filterBankItems(searchableItems, runeDetails, { ...emptyFilters, search: 'r03' }, undefined).map((item) => item.base_item)).toEqual(['Tir Rune'])
  })

  test('searches item adds in the regular query and the add filter', () => {
    const caster = makeItem({
      id: 6,
      affixes_json: JSON.stringify(['Type: Amulet', 'Rarity: Magic', 'Item Faster Cast Rate +10']),
    })
    const casterDetails = new Map([[caster.id, bankItemDetails(caster)]])

    expect(filterBankItems([caster], casterDetails, { ...emptyFilters, search: 'cast rate +10' }, undefined)).toEqual([caster])
    expect(filterBankItems([caster], casterDetails, { ...emptyFilters, search: 'fas' }, undefined)).toEqual([caster])
    expect(filterBankItems([caster], casterDetails, { ...emptyFilters, affix: ['Faster Cast Rate'] }, undefined)).toEqual([caster])
    expect(filterBankItems([caster], casterDetails, { ...emptyFilters, affix: ['Life Steal'] }, undefined)).toEqual([])
  })

  test('matches items that have ALL selected affixes (AND logic)', () => {
    const dualResist = makeItem({
      id: 9,
      base_item: 'Amulet',
      affixes_json: JSON.stringify([
        'Type: Amulet',
        'Rarity: Rare',
        'Fire resistance +20',
        'Lightning resistance +15',
      ]),
    })
    const fireOnly = makeItem({
      id: 10,
      base_item: 'Ring',
      affixes_json: JSON.stringify([
        'Type: Ring',
        'Rarity: Magic',
        'Fire resistance +10',
      ]),
    })
    const lightningOnly = makeItem({
      id: 11,
      base_item: 'Ring',
      affixes_json: JSON.stringify([
        'Type: Ring',
        'Rarity: Magic',
        'Lightning resistance +10',
      ]),
    })
    const noResist = makeItem({
      id: 12,
      base_item: 'Ring',
      affixes_json: JSON.stringify(['Type: Ring', 'Rarity: Normal']),
    })
    const items = [dualResist, fireOnly, lightningOnly, noResist]
    const details = new Map(items.map((item) => [item.id, bankItemDetails(item)]))

    expect(filterBankItems(items, details, { ...emptyFilters, affix: ['Fire resistance'] }, undefined).map((i) => i.id)).toEqual([9, 10])
    expect(filterBankItems(items, details, { ...emptyFilters, affix: ['Lightning resistance'] }, undefined).map((i) => i.id)).toEqual([9, 11])
    expect(filterBankItems(items, details, { ...emptyFilters, affix: ['Fire resistance', 'Lightning resistance'] }, undefined).map((i) => i.id)).toEqual([9])
    expect(filterBankItems(items, details, { ...emptyFilters, affix: ['Fire resistance', 'Cold resistance'] }, undefined).map((i) => i.id)).toEqual([])
  })

  test('matches resist gear when the Paladin skill label is selected', () => {
    const fireRing = makeItem({
      id: 16,
      base_item: 'Ring',
      affixes_json: JSON.stringify([
        'Type: Jewelry',
        'Rarity: Magic',
        'Fire resistance +29',
      ]),
    })
    const coldAmulet = makeItem({
      id: 17,
      base_item: 'Amulet',
      affixes_json: JSON.stringify([
        'Type: Jewelry',
        'Rarity: Magic',
        'Cold resistance +20',
      ]),
    })
    const poisonAmulet = makeItem({
      id: 18,
      base_item: 'Amulet',
      affixes_json: JSON.stringify([
        'Type: Jewelry',
        'Rarity: Magic',
        'Poison resistance +35',
      ]),
    })
    const items = [fireRing, coldAmulet, poisonAmulet]
    const details = new Map(items.map((item) => [item.id, bankItemDetails(item)]))

    expect(filterBankItems(items, details, { ...emptyFilters, affix: ['Resist Fire'] }, undefined).map((i) => i.id)).toEqual([16])
    expect(filterBankItems(items, details, { ...emptyFilters, affix: ['Resist Cold'] }, undefined).map((i) => i.id)).toEqual([17])
    expect(filterBankItems(items, details, { ...emptyFilters, affix: ['Fire resistance'] }, undefined).map((i) => i.id)).toEqual([16])
    expect(filterBankItems(items, details, { ...emptyFilters, affix: ['Poison resistance'] }, undefined).map((i) => i.id)).toEqual([18])
  })

  test('matchesAffixText treats resist and resistance as the same word in any order', () => {
    expect(matchesAffixText('Fire Resistance +29', 'Fire resistance')).toBe(true)
    expect(matchesAffixText('Fire Resistance +29', 'Resist Fire')).toBe(true)
    expect(matchesAffixText('Fire Resistance +29', 'resist fire')).toBe(true)
    expect(matchesAffixText('Poison Resistance +35', 'resist poison')).toBe(true)
    expect(matchesAffixText('Lightning Resistance +5', 'Resist Lightning')).toBe(true)
    expect(matchesAffixText('Item Faster Cast Rate +10', 'Resist Fire')).toBe(false)
    expect(matchesAffixText('Attacker Takes Lightning Damage +1', 'Lightning resistance')).toBe(false)
  })

  test('skill affix filters match +to Skill grants without false positives', () => {
    expect(matchesSkillGrant('Item +2 to Fire Bolt', 'Fire Bolt')).toBe(true)
    expect(matchesSkillGrant('Item +3 to Lightning', 'Lightning')).toBe(true)
    expect(matchesSkillGrant('Item +2 to Charged Bolt', 'Charge')).toBe(false)
    expect(matchesSkillGrant('Lightning Resistance +12', 'Lightning')).toBe(false)

    expect(matchesAffixFilterTerm('Item +2 to Fire Bolt', 'Fire Bolt')).toBe(true)
    expect(matchesAffixFilterTerm('Item +3 to Lightning', 'Lightning')).toBe(true)
    expect(matchesAffixFilterTerm('Lightning Resistance +12', 'Lightning')).toBe(false)
    expect(matchesAffixFilterTerm('Lightning Minimum Damage +1', 'Lightning')).toBe(false)
    expect(matchesAffixFilterTerm('Item +2 to Charged Bolt', 'Charge')).toBe(false)
    expect(matchesAffixFilterTerm('Item +2 to Charged Bolt', 'Charged Bolt')).toBe(true)
    expect(matchesAffixFilterTerm('Fire Resistance +29', 'Resist Fire')).toBe(true)

    const staff = makeItem({
      id: 19,
      base_item: 'Gnarled Staff',
      affixes_json: JSON.stringify([
        'Type: Weapon',
        'Rarity: Rare',
        'Item Singleskill +2 (layer 38)',
        'Item Singleskill +3 (layer 43)',
      ]),
    })
    const orb = makeItem({
      id: 20,
      base_item: 'Dragon Stone',
      affixes_json: JSON.stringify([
        'Type: Weapon',
        'Rarity: Rare',
        'Item Single Skill +2 (layer 37)',
        'Item Single Skill +3 (layer 49)',
      ]),
    })
    const resistRing = makeItem({
      id: 21,
      base_item: 'Ring',
      affixes_json: JSON.stringify([
        'Type: Jewelry',
        'Rarity: Magic',
        'Lightning resistance +25',
      ]),
    })
    const items = [staff, orb, resistRing]
    const details = new Map(items.map((item) => [item.id, bankItemDetails(item)]))

    expect(details.get(20)?.properties).toEqual(['Item +2 to Warmth', 'Item +3 to Lightning'])
    expect(filterBankItems(items, details, { ...emptyFilters, affix: ['Charged Bolt'] }, undefined).map((i) => i.id)).toEqual([19])
    expect(filterBankItems(items, details, { ...emptyFilters, affix: ['Telekinesis'] }, undefined).map((i) => i.id)).toEqual([19])
    expect(filterBankItems(items, details, { ...emptyFilters, affix: ['Lightning'] }, undefined).map((i) => i.id)).toEqual([20])
    expect(filterBankItems(items, details, { ...emptyFilters, affix: ['Fire Bolt'] }, undefined).map((i) => i.id)).toEqual([])
    expect(filterBankItems(items, details, { ...emptyFilters, affix: ['Warmth'] }, undefined).map((i) => i.id)).toEqual([20])
    expect(filterBankItems(items, details, { ...emptyFilters, affix: ['Charge'] }, undefined).map((i) => i.id)).toEqual([])
  })

  test('matches gem types by base item name', () => {
    const chippedSapphire = makeItem({
      id: 13,
      base_item: 'Chipped Sapphire',
      affixes_json: '["Type: Gem", "D2 item code: gcs", "Rarity: Normal"]',
    })
    const chippedRuby = makeItem({
      id: 14,
      base_item: 'Chipped Ruby',
      affixes_json: '["Type: Gem", "D2 item code: gcr", "Rarity: Normal"]',
    })
    const perfectSapphire = makeItem({
      id: 15,
      base_item: 'Perfect Sapphire',
      affixes_json: '["Type: Gem", "D2 item code: gys", "Rarity: Normal"]',
    })
    const items = [chippedSapphire, chippedRuby, perfectSapphire]
    const details = new Map(items.map((item) => [item.id, bankItemDetails(item)]))

    expect(filterBankItems(items, details, { ...emptyFilters, affix: ['Sapphire'] }, undefined).map((i) => i.id)).toEqual([13, 15])
    expect(filterBankItems(items, details, { ...emptyFilters, affix: ['Ruby'] }, undefined).map((i) => i.id)).toEqual([14])
    expect(filterBankItems(items, details, { ...emptyFilters, affix: ['Sapphire', 'Ruby'] }, undefined).map((i) => i.id)).toEqual([])
  })

  test('matches search terms at word boundaries instead of inside other words', () => {
    const damageItem = makeItem({
      id: 7,
      affixes_json: JSON.stringify(['Type: Weapon', 'Rarity: Normal', 'Maximum Damage +1']),
    })
    const mageItem = makeItem({
      id: 8,
      base_item: 'Mage Plate',
      affixes_json: JSON.stringify(['Type: Armor', 'Rarity: Normal']),
    })
    const searchableItems = [damageItem, mageItem]
    const itemDetails = new Map(searchableItems.map((item) => [item.id, bankItemDetails(item)]))

    expect(filterBankItems(searchableItems, itemDetails, { ...emptyFilters, search: 'Mage' }, undefined).map((item) => item.base_item)).toEqual(['Mage Plate'])
  })
})

describe('validateGoldDrafts', () => {
  test('accepts values at the carried and stash caps', () => {
    expect(validateGoldDrafts(99, '990000', '2500000')).toEqual({
      valid: true,
      carriedGold: 990000,
      stashGold: 2500000,
    })
  })

  test('rejects fractions, negatives and values over either cap', () => {
    expect(validateGoldDrafts(10, '100001', '0').valid).toBe(false)
    expect(validateGoldDrafts(10, '1.5', '0').valid).toBe(false)
    expect(validateGoldDrafts(10, '0', '2500001').valid).toBe(false)
  })
})

describe('skill tab affixes', () => {
  test('formatStoredProperty names the skill tab from the stat layer', () => {
    expect(formatStoredProperty('Item Add Skill Tab +3 (layer 3)')).toBe('Item Fire Skills +3')
    expect(formatStoredProperty('item_addskill_tab +2 (layer 8)')).toBe('Summoning Skills +2')
    expect(formatStoredProperty('Item Add Skill Tab +1 (layer 0)')).toBe('Item Bow and Crossbow Skills +1')
  })

  test('names single skills from lines without an Item prefix', () => {
    expect(formatStoredProperty('item_singleskill +3 (layer 47)')).toBe('Item +3 to Fire Ball')
    expect(formatStoredProperty('Single Skill +2 (layer 54)')).toBe('Item +2 to Teleport')
  })

  test('keeps the generic label when the tab layer is unknown', () => {
    expect(formatStoredProperty('Item Add Skill Tab +1 (layer 99)')).toBe('Item Skill Tab +1 (layer 99)')
  })

  test('offers each skill tab once as a canonical affix', () => {
    const labels = canonicalAffixLabels()
    expect(labels).toContain('Fire Skills')
    expect(labels).toContain('Summoning Skills')
    expect(labels.filter((label) => label === 'Combat Skills')).toHaveLength(1)
  })

  test('filters items by their skill tab', () => {
    const item = makeItem({
      id: 30,
      base_item: 'Sacred Globe',
      affixes_json: JSON.stringify([
        'Type: Weapon',
        'Rarity: Magic',
        'Item Add Skill Tab +3 (layer 3)',
      ]),
    })
    const filters = {
      search: '', type: '', class: '', rarity: '', transfer: 'all' as const,
      compatibility: 'all' as const, minLevel: '', maxLevel: '', sockets: '',
    }
    expect(filterBankItems([item], new Map(), { ...filters, affix: ['Fire Skills'] }, undefined)).toEqual([item])
    expect(filterBankItems([item], new Map(), { ...filters, affix: ['Cold Skills'] }, undefined)).toEqual([])
  })
})
