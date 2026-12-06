export type Recipe = {
  id: string
  name: string
  sockets: number
  bases: string[]
  runes: string[]
  level: number
  patch: string
  ladderOnly: boolean
  d2rOnly: boolean
  effects: string[]
  availability?: string[]
  sourceNote?: string
  ladder?: boolean
}

export type RunewordPreview = {
  before: {
    sockets: number
    bases: string[]
    baseItemNote: string
  }
  insertionOrder: { socket: number; rune: string }[]
  after: {
    name: string
    requiredLevel: number
    baseItemNote: string
    effects: string[]
  }
}

export function runewordPreview(recipe: Recipe): RunewordPreview {
  return {
    before: {
      sockets: recipe.sockets,
      bases: recipe.bases,
      baseItemNote: 'Defense or damage, durability, and attribute requirements depend on the specific base. The runeword may raise its level requirement.',
    },
    insertionOrder: recipe.runes.map((rune, index) => ({ socket: index + 1, rune })),
    after: {
      name: recipe.name,
      requiredLevel: recipe.level,
      baseItemNote: "The chosen base's defense or damage and other base properties remain; exact values vary by base.",
      effects: recipe.effects,
    },
  }
}

/** True when the recipe's required character level is within the optional min/max bounds. */
export function matchesRecipeLevel(recipe: Recipe, minLevel: string, maxLevel: string): boolean {
  if (minLevel && recipe.level < Number(minLevel)) return false
  if (maxLevel && recipe.level > Number(maxLevel)) return false
  return true
}
