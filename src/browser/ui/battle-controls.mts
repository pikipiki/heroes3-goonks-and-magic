import { useActionDock } from './action-dock.mjs'
import { keepCommands } from './kept-commands.mjs'
import { uiText } from './primitives.mjs'

const keepBattleCommands = keepCommands([
  'battle-action',
  'battle-spell-confirm',
  'defend',
  'target',
  'end-tactics',
])
const keepAutomaticBattle = keepCommands(['battle-auto'])

export function useBattleControls(root: HTMLElement): void {
  if (root.dataset.mode !== 'battle') return

  const nav = root.querySelector('.mobile-nav')
  const team = root.querySelector('.battle-team-actions')
  if (nav && !nav.querySelector('.target-picker-head'))
    useActionDock(nav, {
      overflow: true,
      limit: 3,
      keepButtons: keepBattleCommands,
      moreLabel: uiText('More', 'Plus'),
    })

  if (team)
    useActionDock(team, {
      overflow: true,
      limit: 1,
      keepButtons: keepAutomaticBattle,
      moreLabel: '⋮',
    })
}
