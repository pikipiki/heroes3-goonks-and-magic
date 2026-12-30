import type { RestartChoice } from '../contracts/graphics.types.mjs'

const MOST_RESTARTS = 3

export function choiceAfterLoss(losses: number): RestartChoice {
  if (losses > MOST_RESTARTS) {
    return 'give-up'
  }

  return losses < 2 ? 'restart' : 'restart-light'
}
