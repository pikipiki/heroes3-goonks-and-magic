import {
  battleActions,
  tacticActions,
  type BattleActionsView,
} from './battle-scene-actions.mjs'
import { heroMovementNode, type HeroRosterState } from './hero-movement.mjs'
import type { Language } from './locale-state.mjs'
import { canCloseTavern } from './native-dialog.mjs'
import type { OnlineLobbyState } from './online-lobby-state.mjs'
import { onlineActions } from './online-scene-actions.mjs'
import {
  backAction,
  sceneActionNode,
  zoomActions,
  type SceneAction,
  type Wording,
} from './scene-action.mjs'
import { townActionIcon } from './town-action-icons.mjs'
import {
  townActions,
  townExitActions,
  type TownActionsState,
} from './town-scene-actions.mjs'

interface MapState {
  readonly hasPath?: boolean
  readonly turn?: boolean
  readonly heroName?: string
  readonly heroes?: readonly unknown[]
  readonly exchangePartners?: readonly unknown[]
}

interface RecruitState {
  readonly recruitAmount?: number
  readonly recruitMaximum?: number
}

type ScreenState = BattleActionsView['state'] &
  TownActionsState &
  OnlineLobbyState &
  MapState &
  HeroRosterState &
  RecruitState & {
    readonly mode: string
    readonly dialogKind?: string
    readonly battleResult?: unknown
    readonly dialogPresentation?: unknown
  }

export interface SceneActionsView extends BattleActionsView {
  readonly state: ScreenState
  readonly onlineLobby: { readonly active: boolean; readonly classic: boolean }
  readonly classicMarket: boolean
  readonly classicExchange: boolean
  readonly classicDialog: boolean
}

type ScreenActions = (view: SceneActionsView) => readonly SceneAction[]

const troopsPicture = './web/h3-theme/troops.svg'
const none: readonly SceneAction[] = []
const ownControls = new Set([
  'menu',
  'lobby',
  'load',
  'campaign',
  'spellbook',
  'mage-guild',
  'connecting',
  'online-login',
])
const ownDialogs = new Set(['blacksmith', 'thieves-guild'])

const acceptActions = (wording: Wording): readonly SceneAction[] => [
  {
    action: 'accept',
    label: wording('✓ Valider', '✓ Confirm'),
    primary: true,
  },
  backAction(wording),
  ...zoomActions,
]

const mapActions: ScreenActions = ({ state, wording }) => {
  const exchange: SceneAction = {
    action: 'hero-exchange',
    label: wording('Échanger', 'Exchange'),
    prefix: '⇄',
    primary: true,
  }

  return [
    {
      action: 'move',
      label: wording('Marcher', 'Move'),
      icon: '➤',
      primary: true,
      disabled: !state.hasPath || !state.turn,
    },
    {
      action: 'heroes',
      label: wording('Troupes', 'Troops'),
      iconSrc: troopsPicture,
      disabled: !state.heroName && !state.heroes?.length,
    },
    {
      action: 'towns',
      label: wording('Villes', 'Towns'),
      iconSrc: townActionIcon('hall'),
    },
    ...(state.turn && state.exchangePartners?.length ? [exchange] : []),
    {
      action: 'endturn',
      label: wording('Fin tour', 'End turn'),
      icon: '☀',
      disabled: !state.turn,
    },
  ]
}

const onlineScreenActions: ScreenActions = ({ state, wording }) =>
  onlineActions(state, wording) ?? acceptActions(wording)

const marketActions: ScreenActions = ({ wording }) => [
  { action: 'market-mobile', label: wording('Vue mobile', 'Mobile view') },
  { action: 'market-back', label: '↩ Back' },
]

const exchangeActions: ScreenActions = ({ classicExchange, wording }) => {
  if (!classicExchange) return none

  return [
    { action: 'exchange-mobile', label: wording('Vue mobile', 'Mobile view') },
    {
      action: 'exchange-close',
      label: wording('Fermer l’échange', 'Close exchange'),
    },
    ...zoomActions,
  ]
}

const dialogActions: ScreenActions = ({ state, classicDialog, wording }) => {
  if (canCloseTavern(state)) return none

  if (state.dialogKind === 'fort')
    return [
      { action: 'back', label: wording('Retour au château', 'Back to castle') },
    ]

  if (state.dialogKind === 'commander')
    return [
      { action: 'presentation-back', label: '↩ Back' },
      ...(classicDialog
        ? [{ action: 'commander-mobile', label: 'Mobile view' }]
        : []),
    ]

  if (state.dialogKind === 'commander-level-up')
    return [
      {
        action: 'accept',
        label: wording('✓ Valider la compétence', '✓ Confirm skill'),
        primary: true,
      },
      ...zoomActions,
    ]

  return acceptActions(wording)
}

const recruitActions: ScreenActions = ({ state, wording }) => [
  {
    action: 'confirm-recruit',
    label: wording('Recruter', 'Recruit'),
    primary: true,
    disabled: !state.turn || !((state.recruitAmount ?? 0) > 0),
  },
  {
    action: 'max-recruit',
    label: wording('Tout', 'All'),
    disabled: !((state.recruitMaximum ?? 0) > 0),
  },
  { action: 'cancel-recruit', label: wording('Retour', 'Back') },
]

const screens = new Map<string, ScreenActions>([
  ['online-lobby', onlineScreenActions],
  ['market', marketActions],
  ['hero-exchange', exchangeActions],
  ['hero', () => none],
  ['fort', () => none],
  ['creature', () => none],
  ['dialog', dialogActions],
  ['town', ({ state, wording }) => townActions(state, wording)],
  [
    'battle',
    (view) =>
      view.capabilities.tactics ? tacticActions(view) : battleActions(view),
  ],
  ['recruit', recruitActions],
])

function screenActions(view: SceneActionsView): readonly SceneAction[] {
  const { state, onlineLobby, classicMarket, wording } = view
  if (state.dialogKind === 'battle-result' && state.battleResult) return none

  if (state.mode === 'map') return mapActions(view)

  if (onlineLobby.active || (state.mode === 'market' && !classicMarket))
    return none

  const actions = screens.get(state.mode)

  return actions ? actions(view) : acceptActions(wording)
}

function usesOwnControls({ state, classicDialog }: SceneActionsView): boolean {
  if (ownControls.has(state.mode)) return true

  if (ownDialogs.has(state.dialogKind ?? '')) return true

  return !!state.dialogPresentation && !classicDialog
}

function sceneActions(view: SceneActionsView): readonly SceneAction[] {
  const { state, onlineLobby, wording } = view
  const online = state.mode === 'online-lobby' && onlineLobby.classic
  const mobileView: SceneAction = {
    action: 'online-mobile',
    label: wording('Vue mobile', 'Mobile view'),
  }
  const extra = online ? [mobileView] : none
  if (usesOwnControls(view)) return extra

  return [
    ...screenActions(view),
    ...(state.mode === 'town' ? townExitActions(state, wording) : none),
    ...extra,
  ]
}

export function sceneActionNodes(
  view: SceneActionsView,
  language: Language,
): readonly HTMLElement[] {
  const buttons = sceneActions(view).map(sceneActionNode)
  if (view.state.mode !== 'map' || !buttons.length) {
    return buttons
  }

  const roster = heroMovementNode(view.state, language)

  return roster ? [roster, ...buttons] : buttons
}
