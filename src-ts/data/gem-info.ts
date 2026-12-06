// Canonical Diablo II gem data.
// Source: Diablo Wiki - Gems (Diablo II)
// https://diablo-archive.fandom.com/wiki/Gems_(Diablo_II)
//
// Gem effects vary by where they are socketed:
// - Weapon: elemental damage / combat stats
// - Armor / Helms: defensive / attribute bonuses
// - Shields: resistances / defensive bonuses
//
// Values scale with gem quality (chipped → perfect).

export type GemQuality = 'chipped' | 'flawed' | 'normal' | 'flawless' | 'perfect'

export type GemSlotEffect = {
  slot: 'Weapon' | 'Armor / Helms' | 'Shields'
  effect: string
}

export type GemQualityEffect = {
  quality: GemQuality
  level: number
  effects: GemSlotEffect[]
}

export type GemInfo = {
  name: string
  color: string
  iconPath: string
  effectsByQuality: GemQualityEffect[]
}

export const GEM_INFO: Record<string, GemInfo> = {
  r: {
    name: 'Ruby',
    color: 'text-red-400',
    iconPath: '/item-icons/gem-ruby.svg',
    effectsByQuality: [
      {
        quality: 'chipped',
        level: 1,
        effects: [
          { slot: 'Weapon', effect: 'Adds 3-4 Fire Damage' },
          { slot: 'Armor / Helms', effect: '+10 to Life' },
          { slot: 'Shields', effect: '12% Resist Fire' },
        ],
      },
      {
        quality: 'flawed',
        level: 5,
        effects: [
          { slot: 'Weapon', effect: 'Adds 5-8 Fire Damage' },
          { slot: 'Armor / Helms', effect: '+17 to Life' },
          { slot: 'Shields', effect: '16% Resist Fire' },
        ],
      },
      {
        quality: 'normal',
        level: 12,
        effects: [
          { slot: 'Weapon', effect: 'Adds 8-12 Fire Damage' },
          { slot: 'Armor / Helms', effect: '+24 to Life' },
          { slot: 'Shields', effect: '22% Resist Fire' },
        ],
      },
      {
        quality: 'flawless',
        level: 15,
        effects: [
          { slot: 'Weapon', effect: 'Adds 10-16 Fire Damage' },
          { slot: 'Armor / Helms', effect: '+31 to Life' },
          { slot: 'Shields', effect: '28% Resist Fire' },
        ],
      },
      {
        quality: 'perfect',
        level: 18,
        effects: [
          { slot: 'Weapon', effect: 'Adds 15-20 Fire Damage' },
          { slot: 'Armor / Helms', effect: '+38 to Life' },
          { slot: 'Shields', effect: '40% Resist Fire' },
        ],
      },
    ],
  },
  y: {
    name: 'Topaz',
    color: 'text-yellow-400',
    iconPath: '/item-icons/gem-topaz.svg',
    effectsByQuality: [
      {
        quality: 'chipped',
        level: 1,
        effects: [
          { slot: 'Weapon', effect: 'Adds 1-8 Lightning Damage' },
          { slot: 'Armor / Helms', effect: '+9% Chance to Find Magic Items' },
          { slot: 'Shields', effect: '12% Resist Lightning' },
        ],
      },
      {
        quality: 'flawed',
        level: 5,
        effects: [
          { slot: 'Weapon', effect: 'Adds 1-14 Lightning Damage' },
          { slot: 'Armor / Helms', effect: '+13% Chance to Find Magic Items' },
          { slot: 'Shields', effect: '16% Resist Lightning' },
        ],
      },
      {
        quality: 'normal',
        level: 12,
        effects: [
          { slot: 'Weapon', effect: 'Adds 1-22 Lightning Damage' },
          { slot: 'Armor / Helms', effect: '+16% Chance to Find Magic Items' },
          { slot: 'Shields', effect: '22% Resist Lightning' },
        ],
      },
      {
        quality: 'flawless',
        level: 15,
        effects: [
          { slot: 'Weapon', effect: 'Adds 1-30 Lightning Damage' },
          { slot: 'Armor / Helms', effect: '+20% Chance to Find Magic Items' },
          { slot: 'Shields', effect: '28% Resist Lightning' },
        ],
      },
      {
        quality: 'perfect',
        level: 18,
        effects: [
          { slot: 'Weapon', effect: 'Adds 1-40 Lightning Damage' },
          { slot: 'Armor / Helms', effect: '+24% Chance to Find Magic Items' },
          { slot: 'Shields', effect: '40% Resist Lightning' },
        ],
      },
    ],
  },
  s: {
    name: 'Sapphire',
    color: 'text-blue-400',
    iconPath: '/item-icons/gem-sapphire.svg',
    effectsByQuality: [
      {
        quality: 'chipped',
        level: 1,
        effects: [
          { slot: 'Weapon', effect: 'Adds 1-3 Cold Damage, 1.0 sec Duration' },
          { slot: 'Armor / Helms', effect: '+10 Max Mana' },
          { slot: 'Shields', effect: '12% Resist Cold' },
        ],
      },
      {
        quality: 'flawed',
        level: 5,
        effects: [
          { slot: 'Weapon', effect: 'Adds 3-5 Cold Damage, 1.4 sec Duration' },
          { slot: 'Armor / Helms', effect: '+17 Max Mana' },
          { slot: 'Shields', effect: '16% Resist Cold' },
        ],
      },
      {
        quality: 'normal',
        level: 12,
        effects: [
          { slot: 'Weapon', effect: 'Adds 4-7 Cold Damage, 2.0 sec Duration' },
          { slot: 'Armor / Helms', effect: '+24 Max Mana' },
          { slot: 'Shields', effect: '22% Resist Cold' },
        ],
      },
      {
        quality: 'flawless',
        level: 15,
        effects: [
          { slot: 'Weapon', effect: 'Adds 6-10 Cold Damage, 2.4 sec Duration' },
          { slot: 'Armor / Helms', effect: '+31 Max Mana' },
          { slot: 'Shields', effect: '28% Resist Cold' },
        ],
      },
      {
        quality: 'perfect',
        level: 18,
        effects: [
          { slot: 'Weapon', effect: 'Adds 10-14 Cold Damage, 3.0 sec Duration' },
          { slot: 'Armor / Helms', effect: '+38 Max Mana' },
          { slot: 'Shields', effect: '40% Resist Cold' },
        ],
      },
    ],
  },
  g: {
    name: 'Emerald',
    color: 'text-green-400',
    iconPath: '/item-icons/gem-emerald.svg',
    effectsByQuality: [
      {
        quality: 'chipped',
        level: 1,
        effects: [
          { slot: 'Weapon', effect: '+10 Poison Damage over 3 Seconds' },
          { slot: 'Armor / Helms', effect: '+3 to Dexterity' },
          { slot: 'Shields', effect: '12% Resist Poison' },
        ],
      },
      {
        quality: 'flawed',
        level: 5,
        effects: [
          { slot: 'Weapon', effect: '+20 Poison Damage over 4 Seconds' },
          { slot: 'Armor / Helms', effect: '+4 to Dexterity' },
          { slot: 'Shields', effect: '16% Resist Poison' },
        ],
      },
      {
        quality: 'normal',
        level: 12,
        effects: [
          { slot: 'Weapon', effect: '+40 Poison Damage over 5 Seconds' },
          { slot: 'Armor / Helms', effect: '+6 to Dexterity' },
          { slot: 'Shields', effect: '22% Resist Poison' },
        ],
      },
      {
        quality: 'flawless',
        level: 15,
        effects: [
          { slot: 'Weapon', effect: '+60 Poison Damage over 6 Seconds' },
          { slot: 'Armor / Helms', effect: '+8 to Dexterity' },
          { slot: 'Shields', effect: '28% Resist Poison' },
        ],
      },
      {
        quality: 'perfect',
        level: 18,
        effects: [
          { slot: 'Weapon', effect: '+100 Poison Damage over 7 Seconds' },
          { slot: 'Armor / Helms', effect: '+10 to Dexterity' },
          { slot: 'Shields', effect: '40% Resist Poison' },
        ],
      },
    ],
  },
  w: {
    name: 'Diamond',
    color: 'text-white',
    iconPath: '/item-icons/gem-diamond.svg',
    effectsByQuality: [
      {
        quality: 'chipped',
        level: 1,
        effects: [
          { slot: 'Weapon', effect: '+28% Damage vs. Undead' },
          { slot: 'Armor / Helms', effect: '+20 to Attack Rating' },
          { slot: 'Shields', effect: 'All Resistances +6%' },
        ],
      },
      {
        quality: 'flawed',
        level: 5,
        effects: [
          { slot: 'Weapon', effect: '+34% Damage vs. Undead' },
          { slot: 'Armor / Helms', effect: '+40 to Attack Rating' },
          { slot: 'Shields', effect: 'All Resistances +8%' },
        ],
      },
      {
        quality: 'normal',
        level: 12,
        effects: [
          { slot: 'Weapon', effect: '+44% Damage vs. Undead' },
          { slot: 'Armor / Helms', effect: '+60 to Attack Rating' },
          { slot: 'Shields', effect: 'All Resistances +11%' },
        ],
      },
      {
        quality: 'flawless',
        level: 15,
        effects: [
          { slot: 'Weapon', effect: '+54% Damage vs. Undead' },
          { slot: 'Armor / Helms', effect: '+80 to Attack Rating' },
          { slot: 'Shields', effect: 'All Resistances +14%' },
        ],
      },
      {
        quality: 'perfect',
        level: 18,
        effects: [
          { slot: 'Weapon', effect: '+68% Damage vs. Undead' },
          { slot: 'Armor / Helms', effect: '+100 to Attack Rating' },
          { slot: 'Shields', effect: 'All Resistances +19%' },
        ],
      },
    ],
  },
  v: {
    name: 'Amethyst',
    color: 'text-purple-400',
    iconPath: '/item-icons/gem-amethyst.svg',
    effectsByQuality: [
      {
        quality: 'chipped',
        level: 1,
        effects: [
          { slot: 'Weapon', effect: '+40 to Attack Rating' },
          { slot: 'Armor / Helms', effect: '+3 to Strength' },
          { slot: 'Shields', effect: '+8 to Defense' },
        ],
      },
      {
        quality: 'flawed',
        level: 5,
        effects: [
          { slot: 'Weapon', effect: '+60 to Attack Rating' },
          { slot: 'Armor / Helms', effect: '+4 to Strength' },
          { slot: 'Shields', effect: '+12 to Defense' },
        ],
      },
      {
        quality: 'normal',
        level: 12,
        effects: [
          { slot: 'Weapon', effect: '+80 to Attack Rating' },
          { slot: 'Armor / Helms', effect: '+6 to Strength' },
          { slot: 'Shields', effect: '+18 to Defense' },
        ],
      },
      {
        quality: 'flawless',
        level: 15,
        effects: [
          { slot: 'Weapon', effect: '+100 to Attack Rating' },
          { slot: 'Armor / Helms', effect: '+8 to Strength' },
          { slot: 'Shields', effect: '+24 to Defense' },
        ],
      },
      {
        quality: 'perfect',
        level: 18,
        effects: [
          { slot: 'Weapon', effect: '+150 to Attack Rating' },
          { slot: 'Armor / Helms', effect: '+10 to Strength' },
          { slot: 'Shields', effect: '+30 to Defense' },
        ],
      },
    ],
  },
  k: {
    name: 'Skull',
    color: 'text-gray-400',
    iconPath: '/item-icons/gem-skull.svg',
    effectsByQuality: [
      {
        quality: 'chipped',
        level: 1,
        effects: [
          { slot: 'Weapon', effect: 'Steals 2% life, 1% Mana per hit' },
          { slot: 'Armor / Helms', effect: 'Replenish Life +2, Regenerate Mana 8%' },
          { slot: 'Shields', effect: 'Attacker Takes 4 Damage' },
        ],
      },
      {
        quality: 'flawed',
        level: 5,
        effects: [
          { slot: 'Weapon', effect: 'Steals 2% life, 2% Mana per hit' },
          { slot: 'Armor / Helms', effect: 'Replenish Life +3, Regenerate Mana 8%' },
          { slot: 'Shields', effect: 'Attacker Takes 8 Damage' },
        ],
      },
      {
        quality: 'normal',
        level: 12,
        effects: [
          { slot: 'Weapon', effect: 'Steals 3% life, 2% Mana per hit' },
          { slot: 'Armor / Helms', effect: 'Replenish Life +3, Regenerate Mana 12%' },
          { slot: 'Shields', effect: 'Attacker Takes 12 Damage' },
        ],
      },
      {
        quality: 'flawless',
        level: 15,
        effects: [
          { slot: 'Weapon', effect: 'Steals 3% life, 3% Mana per hit' },
          { slot: 'Armor / Helms', effect: 'Replenish Life +4, Regenerate Mana 12%' },
          { slot: 'Shields', effect: 'Attacker Takes 16 Damage' },
        ],
      },
      {
        quality: 'perfect',
        level: 18,
        effects: [
          { slot: 'Weapon', effect: 'Steals 4% life, 3% Mana per hit' },
          { slot: 'Armor / Helms', effect: 'Replenish Life +5, Regenerate Mana 19%' },
          { slot: 'Shields', effect: 'Attacker Takes 20 Damage' },
        ],
      },
    ],
  },
}

/** D2 item code suffix -> gem type key */
export const GEM_TYPE_BY_CODE_SUFFIX: Record<string, string> = {
  r: 'ruby',
  y: 'topaz',
  s: 'sapphire',
  g: 'emerald',
  w: 'diamond',
  v: 'amethyst',
  k: 'skull',
}

/** Classic skull codes: chipped, flawed, normal, flawless, perfect. */
const SKULL_CODES = new Set(['skc', 'skf', 'sku', 'skl', 'skz'])

/** Extract the gem type key from a D2 item code (e.g. 'gcr' -> 'r'). */
export function getGemTypeKey(itemCode: string): string | undefined {
  if (!itemCode || itemCode.length < 2) return undefined
  const code = itemCode.toLowerCase()
  if (SKULL_CODES.has(code)) return 'k'
  const suffix = code.slice(-1)
  return suffix in GEM_TYPE_BY_CODE_SUFFIX ? suffix : undefined
}

export function getGemInfo(itemCode: string): GemInfo | undefined {
  const typeKey = getGemTypeKey(itemCode)
  if (!typeKey) return undefined
  return GEM_INFO[typeKey]
}

export function isGemItem(itemCode: string): boolean {
  return getGemTypeKey(itemCode) !== undefined
}
