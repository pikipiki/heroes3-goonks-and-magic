import { createUIElement } from './ui/material-components.mjs'
import { readMessage } from './ui/mui-runtime.mjs'
import { renderExistingChildren } from './ui/render.mjs'

import type { Language } from './locale-state.mjs'

const OVERVIEW_WIDTH = 192
const OVERVIEW_HEIGHT = 130
const CREATURE_PREVIEW_SIZE = 128
const BRAND_NAME = 'GOONK'
const PLAY_ICON = '▶'
const INSPECT_ICON = 'ⓘ'
const CLOSE_ICON = '✕'
const ZOOM_OUT_ICON = '−'
const ZOOM_IN_ICON = '+'
const HERO_ICON = '◎'
const CASTLE_ICON = '♜'

function buttonFor(
  action: string,
  caption: string,
  accessibleName?: string,
): HTMLButtonElement {
  const button = createUIElement('button')
  button.dataset['ui'] = action
  button.textContent = caption
  if (accessibleName) {
    button.setAttribute('aria-label', accessibleName)
  }

  return button
}

function liveParagraph(className: string): HTMLParagraphElement {
  const paragraph = document.createElement('p')
  paragraph.className = className
  paragraph.setAttribute('aria-live', 'polite')

  return paragraph
}

function sceneCanvas(identifier: string, label: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.id = identifier
  canvas.setAttribute('aria-label', label)

  return canvas
}

function battleTeamActions(language: Language): HTMLDivElement {
  const actions = document.createElement('div')
  actions.className = 'battle-team-actions'
  actions.setAttribute('role', 'group')
  actions.setAttribute(
    'aria-label',
    readMessage('mobileShell.battleTeam', language),
  )
  const automatic = buttonFor(
    'battle-auto',
    PLAY_ICON,
    readMessage('mobileShell.autoBattle', language),
  )
  automatic.setAttribute('aria-pressed', 'false')
  const retreat = buttonFor(
    'battle-retreat',
    readMessage('mobileShell.retreat', language),
  )
  actions.append(automatic, retreat)

  return actions
}

function mobileHeader(language: Language): HTMLElement {
  const header = document.createElement('header')
  header.className = 'mobile-top'
  const brand = document.createElement('span')
  brand.className = 'mobile-brand'
  brand.textContent = BRAND_NAME
  const title = document.createElement('div')
  title.className = 'mobile-title'
  title.textContent = readMessage('mobileShell.preparing', language)
  const resources = document.createElement('div')
  resources.className = 'mobile-resources'
  const switchView = buttonFor(
    'hero-mobile',
    readMessage('mobileShell.mobileView', language),
  )
  switchView.classList.add('hero-mobile-switch')
  header.append(
    brand,
    title,
    resources,
    battleTeamActions(language),
    switchView,
  )

  return header
}

function sceneTools(language: Language): HTMLDivElement {
  const tools = document.createElement('div')
  tools.className = 'scene-tools'
  const zoomOut = buttonFor(
    'zoom-out',
    ZOOM_OUT_ICON,
    readMessage('mobileShell.zoomOut', language),
  )
  const zoomIn = buttonFor(
    'zoom-in',
    ZOOM_IN_ICON,
    readMessage('mobileShell.zoomIn', language),
  )
  const heroCaption = readMessage('mobileShell.hero', language)
  const castleCaption = readMessage('mobileShell.castle', language)
  const hero = buttonFor(
    'center',
    `${HERO_ICON} ${heroCaption}`,
    readMessage('mobileShell.centerHero', language),
  )
  hero.classList.add('map-center')
  const castle = buttonFor(
    'center-town',
    `${CASTLE_ICON} ${castleCaption}`,
    readMessage('mobileShell.centerCastle', language),
  )
  castle.classList.add('map-castle')
  tools.append(zoomOut, zoomIn, hero, castle)

  return tools
}

function recruitInput(
  identifier: string,
  kind: string,
  label: string,
): HTMLInputElement {
  const input = document.createElement('input')
  input.id = identifier
  input.type = kind
  input.min = String(0)
  input.step = String(1)
  input.setAttribute('aria-label', label)

  return input
}

function recruitControls(language: Language): HTMLElement {
  const controls = document.createElement('section')
  controls.className = 'mobile-recruit-amount'
  const label = document.createElement('label')
  const caption = document.createElement('span')
  caption.toggleAttribute('data-recruit-quantity-label', true)
  caption.textContent = readMessage('mobileShell.quantity', language)
  const numberInput = recruitInput(
    'recruit-number',
    'number',
    readMessage('mobileShell.recruitQuantity', language),
  )
  const range = recruitInput(
    'recruit-range',
    'range',
    readMessage('mobileShell.adjustRecruitment', language),
  )
  label.append(caption, numberInput)
  const summary = document.createElement('p')
  summary.className = 'recruit-summary'
  controls.append(label, range, summary)

  return controls
}

function playArea(language: Language): HTMLElement {
  const play = document.createElement('main')
  play.className = 'mobile-play'
  const scene = sceneCanvas(
    'mobile-scene',
    readMessage('mobileShell.scene', language),
  )
  const overview = sceneCanvas(
    'mobile-overview',
    readMessage('mobileShell.overview', language),
  )
  overview.width = OVERVIEW_WIDTH
  overview.height = OVERVIEW_HEIGHT
  const menu = document.createElement('div')
  menu.className = 'mobile-menu'
  play.append(
    scene,
    sceneTools(language),
    recruitControls(language),
    overview,
    liveParagraph('scene-hint'),
    menu,
  )

  return play
}

function battlePanel(language: Language): HTMLElement {
  const panel = document.createElement('section')
  panel.className = 'battle-panel'
  const card = document.createElement('div')
  card.className = 'battle-panel-card'
  const inspect = buttonFor(
    'battle-inspect-current',
    '',
    readMessage('mobileShell.inspectCreature', language),
  )
  inspect.classList.add('battle-unit-inspect')
  const portrait = sceneCanvas(
    'battle-creature-detail',
    readMessage('mobileShell.selectedCreature', language),
  )
  portrait.width = CREATURE_PREVIEW_SIZE
  portrait.height = CREATURE_PREVIEW_SIZE
  const icon = document.createElement('span')
  icon.setAttribute('aria-hidden', 'true')
  icon.textContent = INSPECT_ICON
  inspect.append(portrait, icon)
  const details = document.createElement('div')
  details.className = 'battle-unit-info'
  const turn = document.createElement('h2')
  turn.className = 'battle-turn'
  const subtitle = document.createElement('div')
  subtitle.className = 'battle-unit-sub'
  details.append(turn, subtitle)
  const stats = document.createElement('div')
  stats.className = 'battle-unit-stats'
  card.append(inspect, details, stats)
  panel.append(card, liveParagraph('battle-selection'))

  return panel
}

function mobileSheet(language: Language): HTMLElement {
  const sheet = document.createElement('section')
  sheet.className = 'mobile-sheet'
  sheet.setAttribute('role', 'dialog')
  sheet.setAttribute('aria-modal', 'true')
  sheet.setAttribute('aria-labelledby', 'sheet-title')
  const header = document.createElement('header')
  header.className = 'sheet-head'
  const title = document.createElement('h2')
  title.id = 'sheet-title'
  const close = buttonFor(
    'close-sheet',
    CLOSE_ICON,
    readMessage('mobileShell.closePanel', language),
  )
  header.append(title, close)
  const body = document.createElement('div')
  body.className = 'sheet-body'
  sheet.append(header, body)

  return sheet
}

export function createMobileShell(language: Language): HTMLElement {
  const root = document.createElement('section')
  root.id = 'mobile-app'
  root.dataset['mode'] = 'menu'
  root.setAttribute('aria-label', readMessage('mobileShell.label', language))
  const navigation = document.createElement('nav')
  navigation.className = 'mobile-nav'
  navigation.setAttribute(
    'aria-label',
    readMessage('mobileShell.navigation', language),
  )
  const toast = document.createElement('div')
  toast.className = 'toast-mobile'
  toast.setAttribute('role', 'status')
  root.append(
    mobileHeader(language),
    playArea(language),
    battlePanel(language),
    navigation,
    mobileSheet(language),
    toast,
  )
  renderExistingChildren(root)

  return root
}
