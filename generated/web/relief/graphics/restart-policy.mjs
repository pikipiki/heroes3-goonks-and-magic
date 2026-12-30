const MOST_RESTARTS = 3
export function choiceAfterLoss(losses) {
  if (losses > MOST_RESTARTS) {
    return 'give-up'
  }
  return losses < 2 ? 'restart' : 'restart-light'
}
