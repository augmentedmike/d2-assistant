// Canonical Diablo II runes data.
// Source: Diablo Wiki - Runes (Diablo II)
// https://diablo-archive.fandom.com/wiki/Runes_(Diablo_II)
//
// All 33 runes from El to Zod, ranked from most common to rare.

export type Rune = {
  /** Rune number (1-33) */
  nr: number
  /** Rune name */
  name: string
  /** Level requirement (null if none) */
  levelReq: number | null
  /** Drop chance percentage */
  dropChance: number
  /** Boss with highest drop chance */
  boss: string
  /** Difficulty where it drops */
  difficulty: 'Normal' | 'Nightmare' | 'Hell'
}

export const RUNES: Rune[] = [
  { nr: 1, name: 'El', levelReq: 11, dropChance: 50.0570, boss: 'The Countess', difficulty: 'Normal' },
  { nr: 2, name: 'Eld', levelReq: 11, dropChance: 35.7067, boss: 'The Countess', difficulty: 'Normal' },
  { nr: 3, name: 'Tir', levelReq: 13, dropChance: 25.2019, boss: 'The Countess', difficulty: 'Nightmare' },
  { nr: 4, name: 'Nef', levelReq: 13, dropChance: 17.3264, boss: 'The Countess', difficulty: 'Nightmare' },
  { nr: 5, name: 'Eth', levelReq: 15, dropChance: 18.1371, boss: 'The Countess', difficulty: 'Nightmare' },
  { nr: 6, name: 'Ith', levelReq: 15, dropChance: 12.3528, boss: 'The Countess', difficulty: 'Nightmare' },
  { nr: 7, name: 'Tal', levelReq: 17, dropChance: 15.2770, boss: 'The Countess', difficulty: 'Nightmare' },
  { nr: 8, name: 'Ral', levelReq: 19, dropChance: 10.3674, boss: 'The Countess', difficulty: 'Nightmare' },
  { nr: 9, name: 'Ort', levelReq: 21, dropChance: 10.8664, boss: 'The Countess', difficulty: 'Nightmare' },
  { nr: 10, name: 'Thul', levelReq: 23, dropChance: 7.3346, boss: 'The Countess', difficulty: 'Nightmare' },
  { nr: 11, name: 'Amn', levelReq: 25, dropChance: 6.7373, boss: 'The Countess', difficulty: 'Nightmare' },
  { nr: 12, name: 'Sol', levelReq: 27, dropChance: 4.5255, boss: 'The Countess', difficulty: 'Nightmare' },
  { nr: 13, name: 'Shael', levelReq: 29, dropChance: 3.5940, boss: 'The Countess', difficulty: 'Nightmare' },
  { nr: 14, name: 'Dol', levelReq: 31, dropChance: 2.4055, boss: 'The Countess', difficulty: 'Nightmare' },
  { nr: 15, name: 'Hel', levelReq: null, dropChance: 1.8576, boss: 'The Countess', difficulty: 'Nightmare' },
  { nr: 16, name: 'Io', levelReq: 35, dropChance: 1.2409, boss: 'The Countess', difficulty: 'Nightmare' },
  { nr: 17, name: 'Lum', levelReq: 37, dropChance: 0.9323, boss: 'The Countess', difficulty: 'Hell' },
  { nr: 18, name: 'Ko', levelReq: 39, dropChance: 0.6222, boss: 'The Countess', difficulty: 'Hell' },
  { nr: 19, name: 'Fal', levelReq: 41, dropChance: 0.4701, boss: 'The Countess', difficulty: 'Hell' },
  { nr: 20, name: 'Lem', levelReq: 43, dropChance: 0.3136, boss: 'The Countess', difficulty: 'Hell' },
  { nr: 21, name: 'Pul', levelReq: 45, dropChance: 0.2361, boss: 'The Countess', difficulty: 'Hell' },
  { nr: 22, name: 'Um', levelReq: 47, dropChance: 0.1574, boss: 'The Countess', difficulty: 'Hell' },
  { nr: 23, name: 'Mal', levelReq: 49, dropChance: 0.1352, boss: 'The Countess', difficulty: 'Hell' },
  { nr: 24, name: 'Ist', levelReq: 51, dropChance: 0.0901, boss: 'The Countess', difficulty: 'Hell' },
  { nr: 25, name: 'Gul', levelReq: 53, dropChance: 0.0011, boss: 'Andariel', difficulty: 'Hell' },
  { nr: 26, name: 'Vex', levelReq: 55, dropChance: 0.0008, boss: 'Andariel', difficulty: 'Hell' },
  { nr: 27, name: 'Ohm', levelReq: 57, dropChance: 0.0011, boss: 'Andariel', difficulty: 'Hell' },
  { nr: 28, name: 'Lo', levelReq: 59, dropChance: 0.0004, boss: 'Andariel', difficulty: 'Hell' },
  { nr: 29, name: 'Sur', levelReq: 61, dropChance: 0.0004, boss: 'Duriel', difficulty: 'Hell' },
  { nr: 30, name: 'Ber', levelReq: 63, dropChance: 0.0002, boss: 'Duriel', difficulty: 'Hell' },
  { nr: 31, name: 'Jah', levelReq: 65, dropChance: 0.0002, boss: 'Mephisto', difficulty: 'Hell' },
  { nr: 32, name: 'Cham', levelReq: 67, dropChance: 0.0001, boss: 'Mephisto', difficulty: 'Hell' },
  { nr: 33, name: 'Zod', levelReq: null, dropChance: 0.00003, boss: 'Baal', difficulty: 'Hell' },
]

export const RUNE_BY_NAME: Record<string, Rune> = Object.fromEntries(
  RUNES.map((r) => [r.name, r])
)

export const RUNE_BY_NR: Record<number, Rune> = Object.fromEntries(
  RUNES.map((r) => [r.nr, r])
)
