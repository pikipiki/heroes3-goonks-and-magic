import type { KingdomRankingMetric } from './kingdom-ranking-selection.types.mjs'

export function selectKingdomRankingMetric<Metric extends KingdomRankingMetric>(
  metrics: readonly Metric[],
  selected?: KingdomRankingMetric['id'],
): Metric | undefined {
  const selectedMetric = metrics.find((metric) => metric.id === selected)

  if (selectedMetric !== undefined) {
    return selectedMetric
  }

  return metrics[0]
}
