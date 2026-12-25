import { paintCreaturePortraits } from './creature-portraits.mjs'
import { windowOrders } from './engine/game-orders.mjs'
import { readBattleResult } from './engine/state-check.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { drawNativeArea } from './native-area.mjs'
import { required } from './required-value.mjs'
import { useScreenComponents } from './ui/material-components.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'
import { disposeMaterialRoot, showBattleResult } from './ui/mui-runtime.mjs'
import type {
  BattleReport,
  BattleSide,
} from './engine/battle-result-schema.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { StateSource } from './engine/state-store.types.mjs'

export interface BattleResultState {
  readonly report: BattleReport
  readonly confirming: boolean
}

export interface BattleResultServices {
  readonly state: StateSource<BattleResultState>
  readonly titleId: string
  readonly confirm: () => void
}

export interface BattleResultOptions {
  readonly root: Element
  readonly command: SendOrder
}

export interface BattleResultScreen {
  readonly update: (frame: ResultFrame) => void
  readonly paint: (source: HTMLCanvasElement) => boolean
}

interface ResultFrame {
  readonly mode?: string
  readonly dialogKind?: string
  readonly battleResult?: unknown
}

const DIALOG_MODE = 'dialog'
const RESULT_KIND = 'battle-result'
const RESULT_MARK = 'data-battle-result'
const TITLE_ID = 'battle-result-title'
const NATIVE_REDRAW_DELAY = 80

const NO_RESULT: BattleResultState = {
  report: { won: false, description: '', sides: [] },
  confirming: false,
}

function createPanel(): HTMLElement {
  const panel = document.createElement('section')

  panel.className = 'battle-result'
  panel.setAttribute('aria-labelledby', TITLE_ID)

  return panel
}

function receivedResult(frame: ResultFrame): unknown {
  const isShown = frame.mode === DIALOG_MODE && frame.dialogKind === RESULT_KIND

  return isShown ? frame.battleResult : null
}

function paintPortrait(
  canvas: HTMLCanvasElement | null,
  { portrait = [] }: BattleSide,
  source: HTMLCanvasElement,
): void {
  const [left = 0, upper = 0, width = 0, height = 0] = portrait

  if (canvas) {
    drawNativeArea(canvas, source, { x: left, y: upper, w: width, h: height })
  }
}

export function createBattleResult({
  root,
  command,
}: BattleResultOptions): BattleResultScreen {
  const panel = createPanel()
  const state = createStateStore(NO_RESULT)
  let signature = ''
  let captureAt = 0

  function confirm(): void {
    state.publish({ ...state.read(), confirming: true })
    windowOrders.confirm(command)
  }

  function open(): void {
    root.append(panel)
    showBattleResult(panel, { state, titleId: TITLE_ID, confirm })
    useScreenComponents(panel)
  }

  function close(): void {
    if (!panel.isConnected) {
      return
    }

    required(useModalBoundary(panel), 'result window').setOpen(false)
    disposeMaterialRoot(panel, false)
    panel.remove()
    state.publish(NO_RESULT)
    signature = ''
  }

  function receive(received: unknown): void {
    const next = JSON.stringify(received)

    if (next === signature) {
      return
    }

    signature = next
    captureAt = performance.now() + NATIVE_REDRAW_DELAY

    const { report, confirming } = state.read()

    state.publish({ report: readBattleResult(received) ?? report, confirming })
  }

  function update(frame: ResultFrame): void {
    const received = receivedResult(frame)

    root.toggleAttribute(RESULT_MARK, Boolean(received))

    if (!received) {
      close()

      return
    }

    receive(received)

    if (!panel.isConnected) {
      open()
    }
  }

  function paint(source: HTMLCanvasElement): boolean {
    if (!panel.isConnected) {
      return false
    }

    if (performance.now() >= captureAt) {
      for (const [index, side] of state.read().report.sides.entries()) {
        paintPortrait(
          panel.querySelector(`[data-result-side="${index}"]`),
          side,
          source,
        )
      }
    }

    paintCreaturePortraits(panel)

    return true
  }

  return { update, paint }
}
