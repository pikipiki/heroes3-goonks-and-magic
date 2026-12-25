import { windowOrders } from './engine/game-orders.mjs'
import { closestTarget } from './closest-target.mjs'
import {
  creaturePortrait,
  paintCreaturePortraits,
} from './creature-portraits.mjs'
import { plainGameText } from './game-text.mjs'
import { required } from './required-value.mjs'
import { renderMarkup, useScreenComponents } from './ui/material-components.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'

interface CreatureLoss {
  readonly id?: number
  readonly key?: string
  readonly name?: string
  readonly count?: number
}

interface BattleSide {
  readonly name?: string
  readonly winner?: boolean
  readonly portrait?:
    readonly [left: number, top: number, width: number, height: number] | null
  readonly losses?: readonly CreatureLoss[]
}

interface BattleReport {
  readonly won?: boolean
  readonly description?: string
  readonly sides?: readonly BattleSide[]
}

interface ResultState {
  readonly mode?: string
  readonly dialogKind?: string
  readonly battleResult?: BattleReport | null
}

interface ResultOptions {
  readonly root: Element
  readonly command: (action: number) => void
}

const captureDelay = 80
const portraitWidth = 58
const portraitHeight = 64
const nativeWidth = 800
const nativeHeight = 600

function createText<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  value: unknown,
) {
  const element = document.createElement(tag)
  element.textContent = plainGameText(value)

  return element
}

function createLoss(loss: CreatureLoss) {
  const row = document.createElement('article')
  renderMarkup(row, creaturePortrait(loss))
  row.append(
    createText('span', loss.name),
    createText('strong', `−${loss.count}`),
  )

  return row
}

function createSide(side: BattleSide, index: number) {
  const section = document.createElement('section')
  const portrait = document.createElement('canvas')
  portrait.width = portraitWidth
  portrait.height = portraitHeight
  portrait.dataset.resultSide = String(index)
  const heading = document.createElement('header')
  heading.append(
    portrait,
    createText('h3', side.name),
    createText('strong', side.winner ? 'Victorious' : 'Defeated'),
  )
  const list = document.createElement('div')
  list.className = 'result-losses'
  list.append(...(side.losses || []).map(createLoss))
  if (!side.losses?.length) list.append(createText('p', 'No casualties'))

  section.append(
    heading,
    createText('h4', index === 0 ? 'Attacker losses' : 'Defender losses'),
    list,
  )

  return section
}

function renderBattleResult(
  panel: Element,
  report: BattleReport,
  pending: boolean,
) {
  const title = createText('h2', report.won ? 'Victory' : 'Defeat')
  title.id = 'battle-result-title'
  const header = document.createElement('header')
  header.append(title)
  const copy = createText('p', report.description)
  copy.className = 'result-description'
  const sides = document.createElement('div')
  sides.className = 'result-sides'
  sides.append(...(report.sides || []).map(createSide))
  const content = document.createElement('div')
  content.className = 'result-content'
  content.append(copy, sides)
  const button = createText('button', '✓ Confirm')
  button.className = 'primary'
  button.dataset.resultConfirm = ''
  button.disabled = pending
  panel.replaceChildren(header, content, button)
  renderMarkup(panel, panel.innerHTML)
}

function paintSide(
  canvas: HTMLCanvasElement,
  report: BattleReport,
  source: HTMLCanvasElement,
) {
  const region = report.sides?.[Number(canvas.dataset.resultSide)]?.portrait
  if (region?.length !== 4) return

  const [left, top, width, height] = region
  required(canvas.getContext('2d'), 'portrait drawing').drawImage(
    source,
    (left * source.width) / nativeWidth,
    (top * source.height) / nativeHeight,
    (width * source.width) / nativeWidth,
    (height * source.height) / nativeHeight,
    0,
    0,
    portraitWidth,
    portraitHeight,
  )
}

const reportOf = (state: ResultState) =>
  state.mode === 'dialog' && state.dialogKind === 'battle-result'
    ? state.battleResult
    : null

export function createBattleResult({ root, command }: ResultOptions) {
  const panel = document.createElement('section')
  panel.className = 'battle-result'
  panel.setAttribute('aria-labelledby', 'battle-result-title')
  let report: BattleReport | null | undefined
  let key = ''
  let captureAfter = 0
  let pending = false

  panel.addEventListener('click', (event) => {
    const button = closestTarget<HTMLButtonElement>(
      event,
      '[data-result-confirm]',
    )
    if (!button || pending) return

    pending = true
    button.disabled = true
    button.setAttribute('aria-busy', 'true')
    windowOrders.confirm(command)
  })

  function close() {
    if (panel.isConnected) {
      required(useModalBoundary(panel), 'result window').setOpen(false)
      renderMarkup(panel, '')
      panel.remove()
    }

    key = ''
    pending = false
  }

  return {
    update(state: ResultState) {
      report = reportOf(state)
      root.toggleAttribute('data-battle-result', Boolean(report))
      if (!report) {
        close()

        return
      }

      if (!panel.isConnected) root.append(panel)

      const signature = JSON.stringify(report)
      if (signature === key) return

      key = signature
      captureAfter = performance.now() + captureDelay
      renderBattleResult(panel, report, pending)
      useScreenComponents(panel)
    },
    paint(source: HTMLCanvasElement) {
      if (!panel.isConnected || !report) return false

      if (performance.now() >= captureAfter)
        for (const canvas of panel.querySelectorAll<HTMLCanvasElement>(
          '[data-result-side]',
        ))
          paintSide(canvas, report, source)

      paintCreaturePortraits(panel)

      return true
    },
  }
}
