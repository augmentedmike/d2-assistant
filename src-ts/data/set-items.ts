// Canonical Diablo II set items data.
// Source: Diablo Wiki - Set Items (Diablo II)
// https://diablo-archive.fandom.com/wiki/Set_Items_(Diablo_II)

export type SetItem = {
  /** Set name */
  setName: string
  /** Item name */
  itemName: string
  /** Set tier */
  tier: 'normal' | 'exceptional' | 'elite' | 'class'
  /** Class restriction (null if any class) */
  classRestriction: string | null
}

export const SET_ITEMS: SetItem[] = [
  // Normal sets
  { setName: "Angelic Raiment", itemName: "Angelic Raiment", tier: 'normal', classRestriction: null },
  { setName: "Arcanna's Tricks", itemName: "Arcanna's Tricks", tier: 'normal', classRestriction: null },
  { setName: 'Arctic Gear', itemName: 'Arctic Gear', tier: 'normal', classRestriction: null },
  { setName: "Berserker's Arsenal", itemName: "Berserker's Arsenal", tier: 'normal', classRestriction: null },
  { setName: "Cathan's Traps", itemName: "Cathan's Traps", tier: 'normal', classRestriction: null },
  { setName: "Civerb's Vestments", itemName: "Civerb's Vestments", tier: 'normal', classRestriction: null },
  { setName: "Cleglaw's Brace", itemName: "Cleglaw's Brace", tier: 'normal', classRestriction: null },
  { setName: "Death's Disguise", itemName: "Death's Disguise", tier: 'normal', classRestriction: null },
  { setName: "Hsarus' Defense", itemName: "Hsarus' Defense", tier: 'normal', classRestriction: null },
  { setName: 'Infernal Tools', itemName: 'Infernal Tools', tier: 'normal', classRestriction: null },
  { setName: "Iratha's Finery", itemName: "Iratha's Finery", tier: 'normal', classRestriction: null },
  { setName: "Isenhart's Armory", itemName: "Isenhart's Armory", tier: 'normal', classRestriction: null },
  { setName: "Milabrega's Regalia", itemName: "Milabrega's Regalia", tier: 'normal', classRestriction: null },
  { setName: "Sigon's Complete Steel", itemName: "Sigon's Complete Steel", tier: 'normal', classRestriction: null },
  { setName: "Tancred's Battlegear", itemName: "Tancred's Battlegear", tier: 'normal', classRestriction: null },
  { setName: "Vidala's Rig", itemName: "Vidala's Rig", tier: 'normal', classRestriction: null },

  // Exceptional sets
  { setName: "Heaven's Brethren", itemName: "Heaven's Brethren", tier: 'exceptional', classRestriction: null },
  { setName: 'The Disciple', itemName: 'The Disciple', tier: 'exceptional', classRestriction: null },
  { setName: "Hwanin's Majesty", itemName: "Hwanin's Majesty", tier: 'exceptional', classRestriction: null },
  { setName: "Cow King's Leathers", itemName: "Cow King's Leathers", tier: 'exceptional', classRestriction: null },
  { setName: "Naj's Ancient Vestige", itemName: "Naj's Ancient Vestige", tier: 'exceptional', classRestriction: null },
  { setName: "Sander's Folly", itemName: "Sander's Folly", tier: 'exceptional', classRestriction: null },
  { setName: "Sazabi's Grand Tribute", itemName: "Sazabi's Grand Tribute", tier: 'exceptional', classRestriction: null },
  { setName: "Orphan's Call", itemName: "Orphan's Call", tier: 'exceptional', classRestriction: null },

  // Elite and class sets
  { setName: "Aldur's Watchtower", itemName: "Aldur's Watchtower", tier: 'elite', classRestriction: 'Druid' },
  { setName: "Bul-Kathos' Children", itemName: "Bul-Kathos' Children", tier: 'elite', classRestriction: 'Barbarian' },
  { setName: "Griswold's Legacy", itemName: "Griswold's Legacy", tier: 'elite', classRestriction: 'Paladin' },
  { setName: "M'avina's Battle Hymn", itemName: "M'avina's Battle Hymn", tier: 'elite', classRestriction: 'Amazon' },
  { setName: "Natalya's Odium", itemName: "Natalya's Odium", tier: 'elite', classRestriction: 'Assassin' },
  { setName: "Tal Rasha's Wrappings", itemName: "Tal Rasha's Wrappings", tier: 'elite', classRestriction: 'Sorceress' },
  { setName: "Trang-Oul's Avatar", itemName: "Trang-Oul's Avatar", tier: 'elite', classRestriction: 'Necromancer' },
  { setName: 'Immortal King', itemName: 'Immortal King', tier: 'elite', classRestriction: 'Barbarian' },
]

export const SET_BY_NAME: Record<string, SetItem[]> = {}
for (const item of SET_ITEMS) {
  if (!SET_BY_NAME[item.setName]) SET_BY_NAME[item.setName] = []
  SET_BY_NAME[item.setName].push(item)
}

export const SET_NAMES = [...new Set(SET_ITEMS.map((item) => item.setName))].sort()
