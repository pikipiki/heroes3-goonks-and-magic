import { paintCampaign } from './campaign-pictures.mjs'
import { campaignOrders, windowOrders } from './engine/game-orders.mjs'
import { readCampaignSetup } from './engine/state-check.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { required } from './required-value.mjs'
import { renderMarkup, useScreenComponents } from './ui/material-components.mjs'
import { disposeMaterialRoot, showCampaignSetup } from './ui/mui-runtime.mjs'
import type { CampaignSource } from './campaign-pictures.mjs'
import type { CampaignScreenData } from './engine/campaign-setup-schema.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { StateSource, StateStore } from './engine/state-store.mjs'

export type CampaignStage = 'introduction' | 'loading' | 'preparation'

export interface CampaignSetupState {
  readonly stage: CampaignStage
  readonly screen: CampaignScreenData
  readonly starting: boolean
  readonly requested: number | null
}

export interface CampaignSetupActions {
  readonly leave: () => void
  readonly skipIntroduction: () => void
  readonly chooseChapter: (chapterId: number) => void
  readonly chooseBonus: (bonusId: number) => void
  readonly chooseDifficulty: (level: number) => void
  readonly start: () => void
}

export interface CampaignSetupServices {
  readonly state: StateSource<CampaignSetupState>
  readonly actions: CampaignSetupActions
}

export interface CampaignSetupOptions {
  readonly root: Element
  readonly command: SendOrder
}

export interface CampaignSetupScreen {
  readonly update: (frame: CampaignFrame) => void
  readonly paint: (source: CampaignSource) => boolean
}

interface CampaignFrame {
  readonly mode?: string
  readonly rect?: unknown
  readonly campaignScenario?: unknown
}

const PANEL_LABEL = 'Campaign setup'

const STAGES: ReadonlyMap<string | undefined, CampaignStage> = new Map([
  ['campaign-scenario', 'preparation'],
  ['campaign-intro', 'introduction'],
  ['campaign-loading', 'loading'],
])

const FIRST_STATE: CampaignSetupState = {
  stage: 'preparation',
  screen: {},
  starting: false,
  requested: null,
}

function createPanel(): HTMLElement {
  const panel = document.createElement('section')

  panel.className = 'campaign-setup'
  panel.setAttribute('aria-label', PANEL_LABEL)

  return panel
}

function createActions(
  state: StateStore<CampaignSetupState>,
  send: SendOrder,
): CampaignSetupActions {
  function leave(): void {
    windowOrders.cancel(send)
  }

  function skipIntroduction(): void {
    campaignOrders.skipScene(send)
  }

  function chooseChapter(chapterId: number): void {
    campaignOrders.chooseScenario(send, chapterId)
    state.publish({ ...state.read(), requested: chapterId })
  }

  function chooseBonus(bonusId: number): void {
    campaignOrders.chooseBonus(send, bonusId)
  }

  function chooseDifficulty(level: number): void {
    campaignOrders.setDifficulty(send, level)
  }

  function start(): void {
    state.publish({ ...state.read(), starting: true })
    campaignOrders.start(send)
  }

  return {
    leave,
    skipIntroduction,
    chooseChapter,
    chooseBonus,
    chooseDifficulty,
    start,
  }
}

function keepProgress(
  { starting, requested }: CampaignSetupState,
  stage: CampaignStage,
  screen: CampaignScreenData,
): CampaignSetupState {
  const isConfirmed = requested === screen.campaignScenario?.selected

  return {
    stage,
    screen,
    starting: starting && stage === 'preparation',
    requested: isConfirmed ? null : requested,
  }
}

export function createCampaignSetup({
  root,
  command,
}: CampaignSetupOptions): CampaignSetupScreen {
  const panel = createPanel()
  const state = createStateStore(FIRST_STATE)
  const services = { state, actions: createActions(state, command) }
  let signature = ''

  function open(): void {
    required(root.querySelector('.mobile-play'), 'game area').append(panel)
    showCampaignSetup(panel, services)
    useScreenComponents(panel)
  }

  function close(): void {
    if (!panel.isConnected) {
      return
    }

    disposeMaterialRoot(panel, false)
    panel.remove()
    state.publish(FIRST_STATE)
    signature = ''
  }

  function clearNavigation(): void {
    const navigation = root.querySelector(':scope>.mobile-nav')

    if (panel.isConnected && navigation?.childElementCount) {
      renderMarkup(navigation, '', { stable: true })
    }
  }

  function receive(stage: CampaignStage, frame: CampaignFrame): void {
    const next = JSON.stringify([stage, frame.rect, frame.campaignScenario])

    if (next === signature) {
      return
    }

    signature = next

    const screen = readCampaignSetup(frame) ?? state.read().screen

    state.publish(keepProgress(state.read(), stage, screen))
  }

  function update(frame: CampaignFrame): void {
    const stage = STAGES.get(frame.mode)

    if (!stage) {
      close()

      return
    }

    receive(stage, frame)

    if (!panel.isConnected) {
      open()
    }

    clearNavigation()
    queueMicrotask(clearNavigation)
  }

  function paint(source: CampaignSource): boolean {
    if (panel.isConnected) {
      paintCampaign(panel, state.read().screen, source)
    }

    return panel.isConnected
  }

  return { update, paint }
}
