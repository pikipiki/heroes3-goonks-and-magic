export function selectKingdomRankingMetric(metrics, selected) {
  const selectedMetric = metrics.find((metric) => metric.id === selected)
  if (selectedMetric !== undefined) {
    return selectedMetric
  }
  return metrics[0]
}
