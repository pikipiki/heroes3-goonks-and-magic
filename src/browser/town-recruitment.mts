import { createHillFortBridge } from './hill-fort-bridge.mjs'
import { required } from './required-value.mjs'
import { createUIElement } from './ui/material-components.mjs'

interface FortArea {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

interface FortState {
  readonly mode?: string
  readonly dialogKind?: unknown
  readonly dialogPresentation?: unknown
  readonly windowToken?: number
  readonly turn?: boolean
  readonly fortAreas?: readonly FortArea[]
}

interface OpenFort extends FortState {
  readonly fortAreas: readonly FortArea[]
}

interface FortCard {
  readonly area: FortArea
  readonly button: HTMLButtonElement
  readonly canvas: HTMLCanvasElement
}

interface NativeFortOptions {
  readonly root: HTMLElement
  readonly getState: () => FortState
  readonly pointer: (
    point: { readonly x: number; readonly y: number },
    phase: number,
  ) => void
}

export const isNativeFort = (state: FortState): state is OpenFort =>
  state.mode === 'dialog' &&
  state.dialogKind === 'fort' &&
  Boolean(state.fortAreas?.length)

function createPanel() {
  const panel = document.createElement('section')
  panel.className = 'native-fort'
  panel.setAttribute('aria-label', 'Créatures du château')
  const help = document.createElement('p')
  help.className = 'native-fort-help'
  help.textContent = 'Choisis une créature pour recruter tes troupes.'
  const grid = document.createElement('div')
  grid.className = 'native-fort-grid'
  panel.append(help, grid)

  return { panel, grid }
}

function resizeCanvas(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
) {
  if (canvas.width === width && canvas.height === height) return

  canvas.width = width
  canvas.height = height
}

function paintCard({ area, canvas }: FortCard, source: HTMLCanvasElement) {
  const box = canvas.getBoundingClientRect()
  if (
    box.bottom < 0 ||
    box.top > innerHeight ||
    !box.width ||
    !area.w ||
    !area.h
  )
    return

  const scaleX = source.width / 800
  const scaleY = source.height / 600
  const density = Math.min(scaleX, scaleY, devicePixelRatio || 1, 2)
  const width = Math.round(area.w * density)
  const height = Math.round(area.h * density)
  resizeCanvas(canvas, width, height)
  const context = required(canvas.getContext('2d'), 'recruitment canvas')
  context.clearRect(0, 0, width, height)
  context.drawImage(
    source,
    area.x * scaleX,
    area.y * scaleY,
    area.w * scaleX,
    area.h * scaleY,
    0,
    0,
    width,
    height,
  )
}

export function createNativeFort({
  root,
  getState,
  pointer,
}: NativeFortOptions) {
  const play = root.querySelector('.mobile-play')
  const hillFort = createHillFortBridge({ root, getState })
  const { panel, grid } = createPanel()
  let signature = ''
  let cards: readonly FortCard[] = []

  function recruit(index: number) {
    const latest = getState()
    if (!isNativeFort(latest) || !latest.turn) return

    const area = latest.fortAreas[index]
    if (area) pointer({ x: area.x + area.w / 2, y: area.y + area.h / 2 }, 1)
  }

  function createCard(area: FortArea, index: number): FortCard {
    const button = createUIElement('button')
    button.className = 'native-fort-card'
    button.setAttribute(
      'aria-label',
      `Recruter les créatures du niveau ${index + 1}`,
    )
    const canvas = document.createElement('canvas')
    canvas.setAttribute('aria-hidden', 'true')
    button.append(canvas)
    grid.append(button)
    button.addEventListener('click', (event) => {
      event.stopPropagation()
      recruit(index)
    })

    return { area, button, canvas }
  }

  function close() {
    delete root.dataset.nativeFort
    if (!cards.length) return

    for (const { canvas } of cards) resizeCanvas(canvas, 0, 0)

    grid.replaceChildren()
    cards = []
    signature = ''
    panel.remove()
  }

  return {
    paint(source: HTMLCanvasElement) {
      const state = getState()
      if (!isNativeFort(state)) {
        close()

        return hillFort.paint(source)
      }

      root.dataset.nativeFort = 'true'
      if (play && panel.parentElement !== play) play.append(panel)

      const key = JSON.stringify(state.fortAreas)
      if (key !== signature) {
        signature = key
        grid.replaceChildren()
        cards = state.fortAreas.map(createCard)
      }

      for (const card of cards) {
        card.button.disabled = !state.turn
        paintCard(card, source)
      }

      return true
    },
  }
}
