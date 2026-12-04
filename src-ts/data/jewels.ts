// Canonical Diablo II jewels data.
// Source: Diablo Wiki - Jewel (Diablo II)
// https://diablo-archive.fandom.com/wiki/Jewel_(Diablo_II)
//
// Jewels spawn with 1-4 random magical attributes which only have effects
// after being socketed. Unlike gems/runes, jewel attributes don't change
// based on where they're socketed.
// Jewels can be Magic, Rare (up to 4 properties), or Unique (Rainbow Facet).
//
// Note: Yellow = affix can be on Magic or Rare, Blue = Magic only.

export type JewelAffix = {
  /** Affix name */
  name: string
  /** Attributes granted */
  attributes: string
  /** Required item level */
  ilvl: number
  /** Item types this affix can spawn on */
  itemTypes: string[]
}

export const JEWEL_PREFIXES: JewelAffix[] = [
  { name: 'Blanched', attributes: '+5-8 Defense', ilvl: 1, itemTypes: ['Jewels'] },
  { name: 'Eburine', attributes: '+9-20 Defense', ilvl: 16, itemTypes: ['Jewels'] },
  { name: 'Bone', attributes: '+21-40 Defense', ilvl: 32, itemTypes: ['Jewels'] },
  { name: 'Ivory', attributes: '+41-64 Defense', ilvl: 64, itemTypes: ['Jewels'] },
  { name: 'Scarlet', attributes: '+1-4 to Minimum Damage', ilvl: 8, itemTypes: ['Jewels'] },
  { name: 'Crimson', attributes: '+5-8 to Minimum Damage', ilvl: 38, itemTypes: ['Jewels'] },
  { name: 'Carbuncle', attributes: '+1-5 to Maximum Damage', ilvl: 12, itemTypes: ['Jewels'] },
  { name: 'Carmine', attributes: '+6-9 to Maximum Damage', ilvl: 35, itemTypes: ['Jewels'] },
  { name: 'Vermilion', attributes: '+11-15 to Maximum Damage', ilvl: 58, itemTypes: ['Jewels'] },
  { name: 'Cinnabar', attributes: '+5-10% Enhanced Damage', ilvl: 1, itemTypes: ['Jewels'] },
  { name: 'Rusty', attributes: '+11-20% Enhanced Damage', ilvl: 13, itemTypes: ['Jewels'] },
  { name: 'Realgar', attributes: '+21-30% Enhanced Damage', ilvl: 45, itemTypes: ['Jewels'] },
  { name: 'Ruby', attributes: '+31-40% Enhanced Damage', ilvl: 66, itemTypes: ['Jewels'] },
  { name: 'Dun', attributes: '+7-12% Damage Taken Goes to Mana', ilvl: 7, itemTypes: ['Jewels'] },
  { name: 'Brown', attributes: 'Heal Stamina Plus +10-15%', ilvl: 39, itemTypes: ['Jewels'] },
  { name: 'Chestnut', attributes: '+10-15 Max Stamina', ilvl: 1, itemTypes: ['Jewels'] },
  { name: 'Maroon', attributes: '+16-25 Max Stamina', ilvl: 17, itemTypes: ['Jewels'] },
  { name: 'Nickel', attributes: '+10-20 to Attack Rating', ilvl: 1, itemTypes: ['Jewels'] },
  { name: 'Tin', attributes: '+21-40 to Attack Rating', ilvl: 8, itemTypes: ['Jewels'] },
  { name: 'Silver', attributes: '+41-60 to Attack Rating', ilvl: 25, itemTypes: ['Jewels'] },
  { name: 'Argent', attributes: '+61-100 to Attack Rating', ilvl: 44, itemTypes: ['Jewels'] },
  { name: 'Bright', attributes: '+1 to Light Radius +10 to Attack Rating', ilvl: 1, itemTypes: ['Jewels'] },
  { name: 'Emerald', attributes: '+3-7% Better Chance of Getting Magic Items', ilvl: 16, itemTypes: ['Jewels'] },
  { name: 'Zircon', attributes: '+5-10 Mana', ilvl: 3, itemTypes: ['Jewels'] },
  { name: 'Jacinth', attributes: '+11-15 Mana', ilvl: 17, itemTypes: ['Jewels'] },
  { name: 'Turquoise', attributes: '+16-20 Mana', ilvl: 29, itemTypes: ['Jewels'] },
  { name: 'Shimmering', attributes: 'All Resistances +5-10%', ilvl: 16, itemTypes: ['Jewels'] },
  { name: 'Scintillating', attributes: 'All Resistances +11-15%', ilvl: 34, itemTypes: ['Jewels'] },
  { name: 'Lapis Lazuli', attributes: 'Cold Resist +5-15%', ilvl: 2, itemTypes: ['Jewels'] },
  { name: 'Sapphire', attributes: 'Cold Resist +16-30%', ilvl: 19, itemTypes: ['Jewels'] },
  { name: 'Garnet', attributes: 'Fire Resist +5-15%', ilvl: 2, itemTypes: ['Jewels'] },
  { name: 'Ruby', attributes: 'Fire Resist +16-30%', ilvl: 18, itemTypes: ['Jewels'] },
  { name: 'Camphor', attributes: 'Lightning Resist +5-15%', ilvl: 2, itemTypes: ['Jewels'] },
  { name: 'Ambergris', attributes: 'Lightning Resist +16-30%', ilvl: 19, itemTypes: ['Jewels'] },
  { name: 'Beryl', attributes: 'Poison Resist +5-15%', ilvl: 2, itemTypes: ['Jewels'] },
  { name: 'Jade', attributes: 'Poison Resist +16-30%', ilvl: 19, itemTypes: ['Jewels'] },
  { name: 'Aureolic', attributes: '+1-3 to Mana after each Kill', ilvl: 22, itemTypes: ['Jewels'] },
  { name: 'Diamond', attributes: '+25-50 to Attack Rating against Demons +25-40% Damage to Demons', ilvl: 26, itemTypes: ['Jewels'] },
  { name: 'Pearl', attributes: '+25-50 to Attack Rating against Undead +25-50% Damage to Undead', ilvl: 18, itemTypes: ['Jewels'] },
]

export const JEWEL_SUFFIXES: JewelAffix[] = [
  { name: 'Malice', attributes: 'Attacker Takes Damage of 1-5', ilvl: 37, itemTypes: ['Jewels'] },
  { name: 'Fervor', attributes: '15% Increased Attack Speed', ilvl: 39, itemTypes: ['Jewels'] },
  { name: 'Frigidity', attributes: '1-5 Cold Damage - 2 Second Duration', ilvl: 16, itemTypes: ['Jewels'] },
  { name: 'Passion', attributes: '+1-3 Minimum Fire Damage And +6-10 Maximum Fire Damage', ilvl: 15, itemTypes: ['Jewels'] },
  { name: 'Ennui', attributes: '+1 Minimum And +10-20 Maximum Lightning Damage', ilvl: 15, itemTypes: ['Jewels'] },
  { name: 'Ire', attributes: '+2-5 To Maximum Damage', ilvl: 4, itemTypes: ['Jewels'] },
  { name: 'Wrath', attributes: '+6-9 To Maximum Damage', ilvl: 11, itemTypes: ['Jewels'] },
  { name: 'Carnage', attributes: '+11-15 Maximum Damage', ilvl: 25, itemTypes: ['Jewels'] },
  { name: 'Joyfulness', attributes: '+1-4 To Minimum Damage', ilvl: 5, itemTypes: ['Jewels'] },
  { name: 'Bliss', attributes: '+5-10 To Minimum Damage', ilvl: 43, itemTypes: ['Jewels'] },
  { name: 'Envy', attributes: '+20 Poison Damage Over 2 Seconds', ilvl: 1, itemTypes: ['Jewels'] },
  { name: 'Truth', attributes: '7% Faster Hit Recovery', ilvl: 44, itemTypes: ['Jewels'] },
  { name: 'Honor', attributes: 'Replenish Life +1-4', ilvl: 47, itemTypes: ['Jewels'] },
  { name: 'Avarice', attributes: '+10-30% More Gold', ilvl: 1, itemTypes: ['Jewels'] },
  { name: 'Prosperity', attributes: '+5-10% Better Chance Of Getting Magic Items', ilvl: 26, itemTypes: ['Jewels'] },
  { name: 'Spirit', attributes: '+3-8 To Life', ilvl: 1, itemTypes: ['Jewels'] },
  { name: 'Hope', attributes: '+9-20 To Life', ilvl: 45, itemTypes: ['Jewels'] },
  { name: 'Freedom', attributes: 'Requirements -15%', ilvl: 1, itemTypes: ['Jewels'] },
  { name: 'Icicle', attributes: '+2-3 Minimum and +6-10 Maximum Cold Damage - 2 Second Duration', ilvl: 37, itemTypes: ['Jewels'] },
  { name: 'Glacier', attributes: '+4-5 Minimum and +11-15 Maximum Cold Damage - 2 Second Duration', ilvl: 58, itemTypes: ['Jewels'] },
  { name: 'Fire', attributes: '+4-10 Minimum and +11-30 Maximum Fire Damage', ilvl: 36, itemTypes: ['Jewels'] },
  { name: 'Burning', attributes: '+11-25 Minimum and +31-50 Maximum Fire Damage', ilvl: 57, itemTypes: ['Jewels'] },
  { name: 'Lightning', attributes: '+1 Minimum and +21-60 Maximum Lightning Damage', ilvl: 36, itemTypes: ['Jewels'] },
  { name: 'Thunder', attributes: '+1 Minimum and +61-100 Maximum Lightning Damage', ilvl: 57, itemTypes: ['Jewels'] },
  { name: 'Daring', attributes: '+1-3 Dexterity', ilvl: 7, itemTypes: ['Jewels'] },
  { name: 'Daring', attributes: '+4-6 Dexterity', ilvl: 19, itemTypes: ['Jewels'] },
  { name: 'Daring', attributes: '+7-9 Dexterity', ilvl: 36, itemTypes: ['Jewels'] },
  { name: 'Knowledge', attributes: '+1-5 To Energy', ilvl: 9, itemTypes: ['Jewels'] },
  { name: 'Knowledge', attributes: '+4-6 To Energy', ilvl: 24, itemTypes: ['Jewels'] },
  { name: 'Knowledge', attributes: '+7-9 To Energy', ilvl: 41, itemTypes: ['Jewels'] },
  { name: 'Virility', attributes: '+1-4 Strength', ilvl: 18, itemTypes: ['Jewels'] },
  { name: 'Virility', attributes: '+5-6 Strength', ilvl: 33, itemTypes: ['Jewels'] },
  { name: 'Virility', attributes: '+7-9 Strength', ilvl: 50, itemTypes: ['Jewels'] },
]
