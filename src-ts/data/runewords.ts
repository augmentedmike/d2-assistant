// Canonical Diablo II runewords data.
// Source: Diablo Wiki - Rune Words (Diablo II)
// https://diablo-archive.fandom.com/wiki/Rune_Words_(Diablo_II)
//
// Rune words are created by inserting specific runes in order into socketed items.
// The item must have the exact number of sockets required and must be non-magical.

export type Runeword = {
  /** Runeword name */
  name: string
  /** Rune names in insertion order */
  runes: string[]
  /** Valid item types for this runeword */
  itemTypes: string[]
  /** Patch version when introduced */
  patch: 'original' | '1.10' | '1.10-ladder' | '1.11'
  /** Whether this is ladder-only */
  ladderOnly: boolean
}

export const RUNEWORDS: Runeword[] = [
  // Original runewords
  { name: "Ancient's Pledge", runes: ['Ral', 'Ort', 'Tal'], itemTypes: ['Shields'], patch: 'original', ladderOnly: false },
  { name: 'Black', runes: ['Thul', 'Io', 'Nef'], itemTypes: ['Body Armor'], patch: 'original', ladderOnly: false },
  { name: 'Fury', runes: ['Jah', 'Gul', 'Eth'], itemTypes: ['Melee Weapons'], patch: 'original', ladderOnly: false },
  { name: 'Holy Thunder', runes: ['Ral', 'Ort', 'Tal'], itemTypes: ['Missile Weapons'], patch: 'original', ladderOnly: false },
  { name: 'Honor', runes: ['Amn', 'El', 'Ith', 'Tir', 'Ko'], itemTypes: ['Melee Weapons'], patch: 'original', ladderOnly: false },
  { name: "King's Grace", runes: ['Amn', 'Ral', 'Thul'], itemTypes: ['Weapons'], patch: 'original', ladderOnly: false },
  { name: 'Leaf', runes: ['Tir', 'Ral'], itemTypes: ['Staves'], patch: 'original', ladderOnly: false },
  { name: 'Lionheart', runes: ['Hel', 'Lum', 'Fal'], itemTypes: ['Body Armor'], patch: 'original', ladderOnly: false },
  { name: 'Lore', runes: ['Ort', 'Sol'], itemTypes: ['Helms'], patch: 'original', ladderOnly: false },
  { name: 'Malice', runes: ['Ith', 'El', 'Eth'], itemTypes: ['Missile Weapons'], patch: 'original', ladderOnly: false },
  { name: 'Melody', runes: ['Shael', 'Ko'], itemTypes: ['Missile Weapons'], patch: 'original', ladderOnly: false },
  { name: 'Memory', runes: ['Lum', 'Io', 'Sol'], itemTypes: ['Staves'], patch: 'original', ladderOnly: false },
  { name: 'Nadir', runes: ['Nef', 'Tir'], itemTypes: ['Body Armor'], patch: 'original', ladderOnly: false },
  { name: 'Radiance', runes: ['Nef', 'Sol'], itemTypes: ['Helms'], patch: 'original', ladderOnly: false },
  { name: 'Rhyme', runes: ['Shael', 'Eth'], itemTypes: ['Shields'], patch: 'original', ladderOnly: false },
  { name: 'Silence', runes: ['Dol', 'Hel', 'Io', 'Nef', 'Ort', 'Tal'], itemTypes: ['Missile Weapons'], patch: 'original', ladderOnly: false },
  { name: 'Smoke', runes: ['Nef', 'Lum'], itemTypes: ['Body Armor'], patch: 'original', ladderOnly: false },
  { name: 'Stealth', runes: ['Tal', 'Eth'], itemTypes: ['Armor'], patch: 'original', ladderOnly: false },
  { name: 'Steel', runes: ['Tir', 'El'], itemTypes: ['Swords', 'Axes', 'Maces'], patch: 'original', ladderOnly: false },
  { name: 'Strength', runes: ['Amn', 'Tir'], itemTypes: ['Swords', 'Axes', 'Maces'], patch: 'original', ladderOnly: false },
  { name: 'Venom', runes: ['Tal', 'Dol', 'Mal'], itemTypes: ['Weapons'], patch: 'original', ladderOnly: false },
  { name: 'Wealth', runes: ['Lem', 'Ko', 'Tir'], itemTypes: ['Body Armor'], patch: 'original', ladderOnly: false },
  { name: 'White', runes: ['Dol', 'Io'], itemTypes: ['Swords', 'Axes', 'Maces'], patch: 'original', ladderOnly: false },
  { name: 'Zephyr', runes: ['Ort', 'Eth'], itemTypes: ['Bows'], patch: 'original', ladderOnly: false },

  // 1.10 runewords
  { name: 'Beast', runes: ['Ber', 'Tir', 'Um', 'Mal', 'Lum'], itemTypes: ['Melee Weapons'], patch: '1.10', ladderOnly: false },
  { name: 'Bramble', runes: ['Ral', 'Ohm', 'Sur', 'Eth'], itemTypes: ['Body Armor'], patch: '1.10', ladderOnly: false },
  { name: "Breath of the Dying", runes: ['Vex', 'Hel', 'El', 'Eld', 'Zod', 'Eth'], itemTypes: ['Weapons'], patch: '1.10', ladderOnly: false },
  { name: 'Call to Arms', runes: ['Amn', 'Ral', 'Mal', 'Ist', 'Ohm'], itemTypes: ['Weapons'], patch: '1.10', ladderOnly: false },
  { name: 'Chaos', runes: ['Fal', 'Ohm', 'Um'], itemTypes: ['Melee Weapons'], patch: '1.10', ladderOnly: false },
  { name: 'Chains of Honor', runes: ['Dol', 'Um', 'Ber', 'Ist'], itemTypes: ['Body Armor'], patch: '1.10', ladderOnly: false },
  { name: 'Crescent Moon', runes: ['Shael', 'Um', 'Tir'], itemTypes: ['Swords', 'Axes'], patch: '1.10', ladderOnly: false },
  { name: 'Delirium', runes: ['Io', 'Lem', 'Ist', 'Ohm'], itemTypes: ['Helms'], patch: '1.10', ladderOnly: false },
  { name: 'Doom', runes: ['Hel', 'Ohm', 'Um', 'Lo', 'Cham'], itemTypes: ['Axes', 'Polearms'], patch: '1.10', ladderOnly: false },
  { name: 'Duress', runes: ['Shael', 'Um', 'Thul'], itemTypes: ['Body Armor'], patch: '1.10', ladderOnly: false },
  { name: 'Enigma', runes: ['Jah', 'Ith', 'Ber'], itemTypes: ['Body Armor'], patch: '1.10', ladderOnly: false },
  { name: 'Eternity', runes: ['Amn', 'Ber', 'Ist', 'Sol', 'Sur'], itemTypes: ['Weapons'], patch: '1.10', ladderOnly: false },
  { name: 'Exile', runes: ['Vex', 'Ohm', 'Ist', 'Dol'], itemTypes: ['Shields'], patch: '1.10', ladderOnly: false },
  { name: 'Famine', runes: ['Fal', 'Ohm', 'Ort', 'Jah'], itemTypes: ['Axes', 'Hammers'], patch: '1.10', ladderOnly: false },
  { name: 'Gloom', runes: ['Fal', 'Um', 'Pul'], itemTypes: ['Body Armor'], patch: '1.10', ladderOnly: false },
  { name: 'Hand of Justice', runes: ['Sur', 'Cham', 'Amn'], itemTypes: ['Swords', 'Axes', 'Maces'], patch: '1.10', ladderOnly: false },
  { name: 'Heart of the Oak', runes: ['Ko', 'Vex', 'Pul', 'Thul'], itemTypes: ['Staves'], patch: '1.10', ladderOnly: false },
  { name: 'Kingslayer', runes: ['Mal', 'Um', 'Gul', 'Ist'], itemTypes: ['Swords'], patch: '1.10', ladderOnly: false },
  { name: 'Passion', runes: ['Dol', 'Ort', 'Eld', 'Lem'], itemTypes: ['Swords', 'Axes', 'Spears'], patch: '1.10', ladderOnly: false },
  { name: 'Prudence', runes: ['Mal', 'Tir'], itemTypes: ['Body Armor'], patch: '1.10', ladderOnly: false },
  { name: 'Sanctuary', runes: ['Ko', 'Ko', 'Mal'], itemTypes: ['Shields'], patch: '1.10', ladderOnly: false },
  { name: 'Splendor', runes: ['Eth', 'Lum'], itemTypes: ['Scepters'], patch: '1.10', ladderOnly: false },
  { name: 'Stone', runes: ['Shael', 'Um', 'Pul', 'Lum'], itemTypes: ['Missile Weapons'], patch: '1.10', ladderOnly: false },
  { name: 'Wind', runes: ['Sur', 'El'], itemTypes: ['Missile Weapons'], patch: '1.10', ladderOnly: false },

  // 1.10 ladder runewords
  { name: 'Brand', runes: ['Jah', 'Lo', 'Mal', 'Gul'], itemTypes: ['Missile Weapons'], patch: '1.10-ladder', ladderOnly: true },
  { name: 'Death', runes: ['Hel', 'El', 'Vex', 'Ort', 'Gul'], itemTypes: ['Swords', 'Axes'], patch: '1.10-ladder', ladderOnly: true },
  { name: 'Destruction', runes: ['Vex', 'Lo', 'Ber'], itemTypes: ['Swords', 'Axes', 'Maces'], patch: '1.10-ladder', ladderOnly: true },
  { name: 'Dragon', runes: ['Sur', 'Lo', 'Sol'], itemTypes: ['Swords', 'Axes', 'Maces'], patch: '1.10-ladder', ladderOnly: true },
  { name: 'Dream', runes: ['Io', 'Jah', 'Pul'], itemTypes: ['Swords', 'Axes', 'Maces'], patch: '1.10-ladder', ladderOnly: true },
  { name: 'Edge', runes: ['Tir', 'Tal', 'Amn'], itemTypes: ['Swords', 'Axes'], patch: '1.10-ladder', ladderOnly: true },
  { name: 'Faith', runes: ['Ohm', 'Jah', 'Lem', 'Eld'], itemTypes: ['Missile Weapons'], patch: '1.10-ladder', ladderOnly: true },
  { name: 'Fortitude', runes: ['El', 'Sol', 'Dol', 'Lo'], itemTypes: ['Body Armor'], patch: '1.10-ladder', ladderOnly: true },
  { name: 'Grief', runes: ['Eth', 'Tir', 'Lo', 'Mal', 'Ral'], itemTypes: ['Swords', 'Axes'], patch: '1.10-ladder', ladderOnly: true },
  { name: 'Harmony', runes: ['Tir', 'Ith', 'Sol', 'Ko'], itemTypes: ['Missile Weapons'], patch: '1.10-ladder', ladderOnly: true },
  { name: 'Ice', runes: ['Amn', 'Shael', 'Jah', 'Lo'], itemTypes: ['Swords', 'Axes'], patch: '1.10-ladder', ladderOnly: true },
  { name: 'Infinity', runes: ['Ber', 'Mal', 'Ber', 'Ist'], itemTypes: ['Missile Weapons'], patch: '1.10-ladder', ladderOnly: true },
  { name: 'Insight', runes: ['Ral', 'Tir', 'Tal', 'Sol'], itemTypes: ['Staves'], patch: '1.10-ladder', ladderOnly: true },
  { name: 'Last Wish', runes: ['Jah', 'Mal', 'Jah', 'Sur', 'Jah', 'Ber'], itemTypes: ['Swords', 'Axes', 'Maces'], patch: '1.10-ladder', ladderOnly: true },
  { name: 'Lawbringer', runes: ['Amn', 'Lem', 'Ko'], itemTypes: ['Swords', 'Axes', 'Maces'], patch: '1.10-ladder', ladderOnly: true },
  { name: 'Oath', runes: ['Shael', 'Um', 'Pul', 'Lum'], itemTypes: ['Swords', 'Axes', 'Maces'], patch: '1.10-ladder', ladderOnly: true },
  { name: 'Obedience', runes: ['Hel', 'Ko', 'Thul', 'Eth', 'Fal'], itemTypes: ['Polearms'], patch: '1.10-ladder', ladderOnly: true },
  { name: 'Phoenix', runes: ['Vex', 'Vex', 'Lo', 'Jah'], itemTypes: ['Weapons'], patch: '1.10-ladder', ladderOnly: true },
  { name: 'Pride', runes: ['Cham', 'Sur', 'Io', 'Lo'], itemTypes: ['Polearms'], patch: '1.10-ladder', ladderOnly: true },
  { name: 'Rift', runes: ['Jah', 'Mal', 'Ist'], itemTypes: ['Swords', 'Axes', 'Maces'], patch: '1.10-ladder', ladderOnly: true },
  { name: 'Spirit', runes: ['Tal', 'Thul', 'Ort', 'Amn'], itemTypes: ['Swords', 'Shields'], patch: '1.10-ladder', ladderOnly: true },
  { name: 'Voice of Reason', runes: ['Vex', 'Ohm', 'Ist'], itemTypes: ['Swords', 'Axes', 'Maces'], patch: '1.10-ladder', ladderOnly: true },
  { name: 'Wrath', runes: ['Vex', 'Amn', 'Ist'], itemTypes: ['Swords', 'Axes', 'Maces'], patch: '1.10-ladder', ladderOnly: true },

  // 1.11 runewords
  { name: 'Bone', runes: ['Sol', 'Um', 'Um'], itemTypes: ['Body Armor'], patch: '1.11', ladderOnly: false },
  { name: 'Enlightenment', runes: ['Ral', 'Ort', 'Tal'], itemTypes: ['Scepters'], patch: '1.11', ladderOnly: false },
  { name: 'Myth', runes: ['Hel', 'Amn', 'Nef'], itemTypes: ['Body Armor'], patch: '1.11', ladderOnly: false },
  { name: 'Peace', runes: ['Shael', 'Thul', 'Amn'], itemTypes: ['Body Armor'], patch: '1.11', ladderOnly: false },
  { name: 'Principle', runes: ['Ral', 'Gul', 'Eld'], itemTypes: ['Scepters'], patch: '1.11', ladderOnly: false },
  { name: 'Rain', runes: ['Ort', 'Mal', 'Ith'], itemTypes: ['Body Armor'], patch: '1.11', ladderOnly: false },
  { name: 'Treachery', runes: ['Shael', 'Thul', 'Lem'], itemTypes: ['Body Armor'], patch: '1.11', ladderOnly: false },
]

export const RUNEWORD_BY_NAME: Record<string, Runeword> = Object.fromEntries(
  RUNEWORDS.map((rw) => [rw.name, rw])
)

export const RUNEWORDS_BY_PATCH: Record<string, Runeword[]> = {
  original: RUNEWORDS.filter((rw) => rw.patch === 'original'),
  '1.10': RUNEWORDS.filter((rw) => rw.patch === '1.10'),
  '1.10-ladder': RUNEWORDS.filter((rw) => rw.patch === '1.10-ladder'),
  '1.11': RUNEWORDS.filter((rw) => rw.patch === '1.11'),
}
