export function creatureRankTabSelection(view, integrated) {
  if (integrated) {
    return []
  }
  const detailSelected = view === 'detail'
  const radarSelected = view === 'radar'
  const detail = {
    key: 'detail',
    selected: detailSelected,
  }
  const radar = {
    key: 'radar',
    selected: radarSelected,
  }
  return [detail, radar]
}
