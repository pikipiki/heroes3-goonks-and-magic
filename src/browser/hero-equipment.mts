import { heroOrders } from './engine/hero-orders.mjs'
import { createArtifactSwapReturn } from './artifact-swap-return.mjs'
import { closestTarget } from './closest-target.mjs'
import { createArmyActions } from './hero-army-actions.mjs'
import {
  createHeroArmyDockActions,
  createSheetActions,
} from './hero-equipment-actions.mjs'
import { createHeroView } from './hero-equipment-view.mjs'
import {
  clearSelection,
  createHeroSession,
  destinationOf,
  heroArmyOf,
  heroOf,
} from './hero-sheet-data.mjs'
import { required } from './required-value.mjs'
import { createTroopDeployment } from './troop-deployment.mjs'
import { createTroopEquipment } from './troop-equipment.mjs'
import {
  createPanelMount,
  useScreenComponents,
} from './ui/material-components.mjs'
import type { TroopPortraitSource } from './hero-army-view.types.mjs'
import type { HeroSession, HeroState } from './hero-sheet-data.mjs'
import type { HeroPortrait } from './hero-sheet-markup.mjs'

export { paintArtifactIcons } from './artifact-icons.mjs'
export { armySlotMarkup } from './hero-army-markup.mjs'
export { equipmentSlotNames } from './hero-artifact-markup.mjs'

interface HeroEquipmentOptions {
  readonly root: HTMLElement
  readonly command: (action: number, ...values: number[]) => void
  readonly onViewChange?: () => void
  readonly portrait?: HeroPortrait
  readonly portraitSource?: TroopPortraitSource
  readonly notify?: (message: string) => void
  readonly onManage?: (army: number, slot: number) => void
  readonly onUpgradeAll?: (army: number) => void
}

const heroModes = new Set<unknown>(['hero', 'creature'])

if (typeof Image !== 'undefined') {
  const image = new Image()
  image.src = new URL('./h3-theme/hero-silhouette.svg', import.meta.url).href
  image.decode?.().catch(() => {})
}

function createPanel() {
  const panel = document.createElement('section')
  panel.className = 'hero-equipment-page'
  useScreenComponents(panel)
  panel.setAttribute('aria-label', 'Hero equipment')

  return panel
}

function showsTranslatedText(session: HeroSession) {
  if (['army', 'sets', 'war-machines'].includes(session.tab)) return true

  if (session.tab !== 'skills') return false

  return !!heroOf(session).skills?.some(({ espionage }) => espionage)
}

function settleState(
  session: HeroSession,
  next: HeroState,
  swapReturn: ReturnType<typeof createArtifactSwapReturn>,
) {
  const { state } = session
  const opened = !heroModes.has(state.mode) && next.mode === 'hero'
  const visiting = opened && next.heroWindow?.owned === false
  if (visiting) {
    session.tab = 'skills'
    clearSelection(session)
  }

  if (next.heroWindow?.id !== state.heroWindow?.id) session.destination = null

  if (session.confirming)
    session.confirming = swapReturn.settle(next.heroWindow)

  session.state = next
  if (!destinationOf(session)) session.destination = null

  return visiting
}

function bindPanel(
  panel: HTMLElement,
  actions: ReturnType<typeof createSheetActions>,
) {
  panel.addEventListener('dragstart', (event) => event.preventDefault())
  panel.addEventListener('click', (event) => {
    const button = closestTarget<HTMLButtonElement>(event, 'button')
    if (!button || button.disabled) return

    const action = actions.find(([name]) => button.hasAttribute(name))
    action?.[1](button, event)
  })
}

function createDeployment(
  { command, root }: Required<HeroEquipmentOptions>,
  modeOf: () => string | undefined,
) {
  const dialog = createTroopDeployment({ root, command })
  let requested: number | null = null

  return {
    update: dialog.update,
    paint: dialog.paint,
    request(slot: number) {
      const mode = modeOf()
      if (mode === 'hero') dialog.show(slot)
      else if (mode === 'map') {
        requested = slot
        heroOrders.open(command)
      }
    },
    showRequested(mode: string | undefined) {
      if (requested === null || mode !== 'hero') return

      const slot = requested
      requested = null
      dialog.show(slot)
    },
  }
}

const signatureOf = ({
  armies,
  heroWindow,
  troopDeployment,
  turn,
}: HeroState) => JSON.stringify([heroWindow, turn, armies, troopDeployment])

function createUpgradeAction(
  session: HeroSession,
  onUpgradeAll: (army: number) => void,
): () => void {
  function upgradeArmy(): void {
    const troops = heroArmyOf(session)
    if (troops) {
      onUpgradeAll(troops.id)
    }
  }

  return upgradeArmy
}

function createHeroSheet(
  options: Required<HeroEquipmentOptions>,
  session: HeroSession,
  troopEquipment: ReturnType<typeof createTroopEquipment>,
) {
  const { command, onViewChange, portrait, portraitSource, root } = options
  const swapReturn = createArtifactSwapReturn(command)
  const panel = createPanel()
  const play = required(root.querySelector('.mobile-play'), 'game area')
  const mount = createPanelMount(panel, play)
  let signature = ''
  let classic = false

  function forgetSignature(): void {
    signature = ''
  }

  function render(): void {
    view.render()
  }

  const shared = { ...options, session, render, forgetSignature }
  const army = createArmyActions(shared)
  const dockActions = createHeroArmyDockActions(
    session,
    army,
    options.onManage,
    troopEquipment,
  )
  const upgradeArmy = createUpgradeAction(session, options.onUpgradeAll)
  const view = createHeroView({
    panel,
    mount,
    session,
    portrait,
    portraitSource,
    dockActions,
    onUpgradeAll: upgradeArmy,
  })

  function markView() {
    root.dataset['heroView'] = classic ? 'classic' : 'mobile'
  }

  function switchView(value: boolean) {
    if (value) session.destination = null

    classic = value
    markView()
    mount.toggle(!classic && session.state.mode === 'hero')
    view.refreshDock()
    onViewChange()
  }

  const showClassic = () => switchView(true)

  const parts = { panel, army, swapReturn, showClassic }
  bindPanel(panel, createSheetActions({ ...shared, ...parts }))
  window.addEventListener('goonk-language', () => {
    if (showsTranslatedText(session) && mount.mounted) render()
  })

  return {
    mount,
    view,
    showMobile: () => switchView(false),
    settle(next: HeroState) {
      if (session.confirming) forgetSignature()

      if (settleState(session, next, swapReturn)) view.forgetScroll()
    },
    show(next: HeroState) {
      if (next.mode !== 'hero') {
        view.release()
        forgetSignature()
        classic = false
        delete root.dataset['heroView']

        return
      }

      markView()
      mount.toggle(!classic)
      const key = signatureOf(next)
      if (key === signature) return

      signature = key
      render()
    },
  }
}

export function createHeroEquipment({
  root,
  command,
  onViewChange = () => {},
  portrait = () => null,
  portraitSource = () => undefined,
  notify = () => {},
  onManage = () => {},
  onUpgradeAll = () => {},
}: HeroEquipmentOptions) {
  const callbacks = {
    onViewChange,
    portrait,
    portraitSource,
    notify,
    onManage,
    onUpgradeAll,
  }
  const options = { root, command, ...callbacks }
  const session = createHeroSession()
  const troopEquipment = createTroopEquipment({ root, command })
  const deployment = createDeployment(options, () => session.state.mode)
  const { mount, settle, show, showMobile, view } = createHeroSheet(
    options,
    session,
    troopEquipment,
  )

  return {
    showDeployment: deployment.request,
    showMobile,
    showArmy() {
      session.tab = 'army'
      clearSelection(session)
      if (session.state.mode === 'hero') showMobile()
    },
    update(next: HeroState) {
      deployment.update(next)
      troopEquipment.update(next)
      settle(next)
      deployment.showRequested(next.mode)
      show(next)
    },
    paint(source: HTMLCanvasElement) {
      if (deployment.paint()) return true

      if (troopEquipment.paint()) return true

      if (!mount.mounted) return false

      if (!document.hidden) view.paint(source)

      return true
    },
  }
}
