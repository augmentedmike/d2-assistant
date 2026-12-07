import { describe, expect, test } from 'bun:test'
import { STAR_PROMPT_EVERY, shouldPromptForStar } from '../src-ts/starPrompt'

describe('shouldPromptForStar', () => {
  test('prompts on every fourth open only', () => {
    expect(STAR_PROMPT_EVERY).toBe(4)
    expect([0, 1, 2, 3, 5, 6, 7].map((opens) => shouldPromptForStar(opens, false))).toEqual([
      false, false, false, false, false, false, false,
    ])
    expect(shouldPromptForStar(4, false)).toBe(true)
    expect(shouldPromptForStar(8, false)).toBe(true)
  })

  test('never prompts once the star is acknowledged', () => {
    expect(shouldPromptForStar(4, true)).toBe(false)
    expect(shouldPromptForStar(8, true)).toBe(false)
  })
})
