export const battleBudget = {
  statesPerSecond: 6,
  slowFrameRatio: 0.05,
  longFrames: 4,
  p95: 67,
  openingLongFrames: 24,
  openingMax: 500,
}

export function frameStatistics(frames: readonly number[]) {
  const sorted = [...frames].sort((first, second) => first - second)
  const percentile = (ratio: number) =>
    sorted.length
      ? sorted[Math.min(sorted.length - 1, Math.floor(ratio * sorted.length))]
      : 0
  const slowFrames = frames.filter((duration) => duration > 50).length
  return {
    frameCount: frames.length,
    slowFrames,
    slowFrameRatio: frames.length ? slowFrames / frames.length : 0,
    longFrames: frames.filter((duration) => duration > 100).length,
    p50: percentile(0.5),
    p95: percentile(0.95),
    max: sorted.at(-1) ?? 0,
  }
}
