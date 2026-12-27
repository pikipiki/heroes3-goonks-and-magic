import { paintCampaign } from './campaign-pictures.mjs'
import { createActions } from './campaign-setup-actions.mjs'
import { readCampaignSetup } from './engine/state-check.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { required } from './required-value.mjs'
import { useScreenComponents } from './ui/material-components.mjs'
import { clearRenderedNodes } from './ui/render.mjs'
import { disposeMaterialRoot, showCampaignSetup } from './ui/mui-runtime.mjs'
import type { CampaignSource } from './campaign-pictures.types.mjs'
import type {
  CampaignSetupState,
  CampaignStage,
} from './campaign-setup-actions.types.mjs'
import type { CampaignScreenData } from './engine/campaign-setup-schema.mjs'
import type { SendOrder } from './engine/order-codes.mjs'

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
      clearRenderedNodes(navigation, { stable: true })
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
