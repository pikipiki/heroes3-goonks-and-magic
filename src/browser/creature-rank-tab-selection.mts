import type { CreatureRankTabSelection } from './creature-rank-tab-selection.types.mjs'

export function creatureRankTabSelection(
  view: string | undefined,
  integrated: boolean,
): CreatureRankTabSelection[] {
  if (integrated) {
    return []
  }

  const detailSelected = view === 'detail'
  const radarSelected = view === 'radar'
  const detail: CreatureRankTabSelection = {
    key: 'detail',
    selected: detailSelected,
  }
  const radar: CreatureRankTabSelection = {
    key: 'radar',
    selected: radarSelected,
  }

  return [detail, radar]
}
