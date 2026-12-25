import { campaignOrders, windowOrders } from './engine/game-orders.mjs'
import {
  campaignMarkup,
  type CampaignState,
  type Progress,
  type Region,
} from './campaign-setup-markup.mjs'
import { closestTarget } from './closest-target.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import { renderMarkup, useScreenComponents } from './ui/material-components.mjs'

interface CampaignOptions {
  readonly root: Element
  readonly command: (action: number, value?: number) => void
}

type CampaignSource = CanvasImageSource & {
  readonly width: number
  readonly height: number
}

const campaignModes = new Set<unknown>([
  'campaign-scenario',
  'campaign-intro',
  'campaign-loading',
])
const campaignSelects = [
  'data-campaign-scenario-select',
  'data-campaign-difficulty',
]

function paintRegion(
  canvas: HTMLCanvasElement | null,
  region: Region | undefined,
  source: CampaignSource,
) {
  if (!canvas || !region?.w) return

  const sourceScaleX = source.width / 800
  const sourceScaleY = source.height / 600
  const box = canvas.getBoundingClientRect()
  const pixelRatio = Math.min(devicePixelRatio || 1, 2)
  const width = Math.max(1, Math.round(box.width * pixelRatio))
  const height = Math.max(1, Math.round(box.height * pixelRatio))
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }

  const context = required(canvas.getContext('2d'), 'campaign canvas context')
  const scale = Math.min(width / region.w, height / region.h)
  const drawWidth = region.w * scale
  const drawHeight = region.h * scale
  context.fillStyle = '#19130c'
  context.fillRect(0, 0, width, height)
  context.drawImage(
    source,
    region.x * sourceScaleX,
    region.y * sourceScaleY,
    region.w * sourceScaleX,
    region.h * sourceScaleY,
    (width - drawWidth) / 2,
    (height - drawHeight) / 2,
    drawWidth,
    drawHeight,
  )
}

function paintCampaign(
  panel: Element,
  { campaignScenario, rect }: CampaignState,
  source: CampaignSource,
) {
  const paint = (selector: string, region: Region | undefined) =>
    paintRegion(
      panel.querySelector<HTMLCanvasElement>(selector),
      region,
      source,
    )

  paint('.campaign-map', campaignScenario?.mapRect)
  paint('.campaign-video', rect || { x: 0, y: 0, w: 800, h: 600 })
  for (const bonus of campaignScenario?.bonuses || [])
    paint(`[data-campaign-bonus-preview="${bonus.id}"]`, bonus.rect)
}

function focusedSelect(active: Element | null) {
  const select = active?.closest(
    '.material-select-host',
  )?.previousElementSibling

  return campaignSelects.find((name) => select?.hasAttribute(name))
}

function restoreFocus(
  panel: Element,
  bonus: string | undefined,
  select: string | undefined,
) {
  const focus = (selector: string) =>
    panel.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true })

  if (bonus !== undefined) focus(`[data-campaign-bonus="${bonus}"]`)
  else if (select) {
    useScreenComponents(panel)
    focus(`[${select}]+.material-select-host [role=combobox]`)
  }
}

function renderPanel(
  panel: Element,
  state: CampaignState,
  progress: Progress,
  chosen: string | undefined,
) {
  const scroll = panel.querySelector('.campaign-scroll')?.scrollTop || 0
  const active = document.activeElement
  const bonus = active?.closest<HTMLElement>('[data-campaign-bonus]')?.dataset
    .campaignBonus
  const select = chosen || focusedSelect(active)
  renderMarkup(panel, campaignMarkup(state, progress))
  const scroller = panel.querySelector('.campaign-scroll')
  if (scroller) scroller.scrollTop = scroll

  restoreFocus(panel, bonus, select)
}

function createCampaignHost(
  root: Element,
  listeners: Readonly<Record<'click' | 'change', (event: Event) => void>>,
) {
  const play = root.querySelector('.mobile-play')
  let panel: HTMLElement | undefined

  return {
    get panel() {
      return panel
    },
    mount() {
      panel = document.createElement('section')
      panel.className = 'campaign-setup'
      panel.setAttribute('aria-label', 'Campaign setup')
      useScreenComponents(panel)
      panel.addEventListener('click', listeners.click)
      panel.addEventListener('change', listeners.change)
      required(play, 'mobile play area').append(panel)
    },
    unmount() {
      panel?.removeEventListener('click', listeners.click)
      panel?.removeEventListener('change', listeners.change)
      panel?.remove()
      panel = undefined
    },
    clearNav() {
      const navigation = root.querySelector(':scope>.mobile-nav')
      if (panel && navigation?.childElementCount)
        renderMarkup(navigation, '', { stable: true })
    },
  }
}

export function createCampaignSetup({ root, command }: CampaignOptions) {
  const host = createCampaignHost(root, { click, change })
  let state: CampaignState = {}
  let key = ''
  let starting = false
  let requested: number | null = null

  function render(chosen?: string) {
    const panel = required(host.panel, 'campaign panel')
    const waiting = requested !== null
    renderPanel(panel, state, { starting, waiting }, chosen)
  }

  function click(event: Event) {
    const button = closestTarget<HTMLButtonElement>(event, 'button')
    if (!button || button.disabled) return

    if (button.hasAttribute('data-campaign-back')) windowOrders.cancel(command)

    if (button.hasAttribute('data-campaign-continue'))
      campaignOrders.skipScene(command)

    if (button.dataset.campaignBonus !== undefined)
      campaignOrders.chooseBonus(command, Number(button.dataset.campaignBonus))

    if (button.hasAttribute('data-campaign-start')) {
      starting = true
      render()
      campaignOrders.start(command)
    }
  }

  function change({ target }: Event) {
    if (!(target instanceof HTMLSelectElement)) return

    if (target.hasAttribute('data-campaign-scenario-select')) {
      requested = Number(target.value)
      campaignOrders.chooseScenario(command, requested)
      render('data-campaign-scenario-select')
    }

    if (target.hasAttribute('data-campaign-difficulty'))
      campaignOrders.setDifficulty(command, Number(target.value))
  }

  function close() {
    if (!host.panel) return

    host.unmount()
    key = ''
    starting = false
    requested = null
  }

  function refresh() {
    const { mode, campaignScenario } = state
    if (requested === campaignScenario?.selected) requested = null

    if (mode !== 'campaign-scenario') starting = false

    const signature = JSON.stringify([
      mode,
      campaignScenario,
      starting,
      requested,
      getLanguage(),
    ])
    if (key === signature) return

    key = signature
    render()
  }

  return {
    update(next: CampaignState) {
      state = next
      if (!campaignModes.has(state.mode)) {
        close()

        return
      }

      if (!host.panel) host.mount()

      host.clearNav()
      queueMicrotask(host.clearNav)
      refresh()
    },
    paint(source: CampaignSource) {
      if (!host.panel) return false

      paintCampaign(host.panel, state, source)

      return true
    },
    get active() {
      return Boolean(host.panel)
    },
  }
}
