export const STAR_ACKNOWLEDGED_KEY = 'd2-assistant.github-star-acknowledged'
export const STAR_OPEN_COUNT_KEY = 'd2-assistant.github-star-opens'
export const STAR_PROMPT_EVERY = 4

/**
 * True on every fourth app open until the user confirms the star.
 * "Later" resets the counter, so the next prompt comes four opens later.
 */
export function shouldPromptForStar(opens: number, acknowledged: boolean): boolean {
  return !acknowledged && opens > 0 && opens % STAR_PROMPT_EVERY === 0
}
