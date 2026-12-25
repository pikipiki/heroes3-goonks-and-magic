import { restoreActionDock, useActionDock } from './action-dock.mjs'
import { useBattleControls } from './battle-controls.mjs'
import { keepCommands } from './kept-commands.mjs'
import { takeMithrilReturn } from './mithril-action.mjs'
import { decorateButton } from './primitives.mjs'

const mapLimit = 4
const keepTownCommands = keepCommands(['build', 'back'])
const keepCompactCommands = keepCommands(['move', 'endturn'])

const isCompactMap = (root: HTMLElement) =>
  root.dataset.mode === 'map' &&
  root.clientWidth > root.clientHeight &&
  root.clientHeight < 600

const foldsOnMap = (nav: Element) =>
  !!nav.querySelector('[data-ui=hero-exchange]') ||
  !!nav.querySelector('button[data-mithril-open]') ||
  [...nav.querySelectorAll<HTMLElement>(':scope>button')].filter(
    (button) =>
      !button.hidden && !button.classList.contains('ui-overflow-trigger'),
  ).length > mapLimit

function useMapDock(nav: Element) {
  const mithril = nav.querySelector('button[data-mithril-open]')
  const kept = mithril
    ? ['move', 'endturn', 'towns']
    : ['move', 'heroes', 'endturn']
  useActionDock(nav, {
    overflow: true,
    limit: mithril ? 3 : mapLimit,
    keepButtons: keepCommands(kept),
  })
  if (!mithril) return

  const more = nav.querySelector(':scope>.ui-overflow-trigger')
  for (const command of kept) {
    const button = nav.querySelector(`:scope>[data-ui="${command}"]`)
    if (button) nav.insertBefore(button, more)
  }
}

function unfoldDock(nav: Element, returningMithril: boolean) {
  if (!nav.classList.contains('ui-action-dock')) return

  useActionDock(nav, { overflow: false })
  if (returningMithril) restoreActionDock(nav)

  nav.classList.remove('ui-action-dock')
}

export function useNavigation(nav: HTMLElement): void {
  const returningMithril = takeMithrilReturn(nav)
  nav.classList.add('ui-navigation')
  for (const button of nav.querySelectorAll<HTMLElement>(':scope>button'))
    decorateButton(button)

  const root = nav.closest<HTMLElement>('#mobile-app')
  const compact = !!root && isCompactMap(root)
  nav.classList.toggle('ui-map-compact', compact)
  const mode = root?.dataset.mode
  if (root && mode === 'battle') useBattleControls(root)
  else if (mode === 'town')
    useActionDock(nav, {
      overflow: true,
      limit: 3,
      keepButtons: keepTownCommands,
    })
  else if (compact)
    useActionDock(nav, {
      overflow: true,
      limit: 3,
      keepButtons: keepCompactCommands,
    })
  else if (mode === 'map' && foldsOnMap(nav)) useMapDock(nav)
  else unfoldDock(nav, returningMithril)
}
