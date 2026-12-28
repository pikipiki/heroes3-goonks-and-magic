export function battleResultHasScore(
  score: number | null | undefined,
): boolean {
  const hasScore = score !== null && score !== undefined

  return hasScore
}
