import { readTavern } from './engine/state-check.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { canCloseTavern } from './native-dialog.mjs'
import { required } from './required-value.mjs'
import { paintPortrait } from './tavern-portraits.mjs'
import { useScreenComponents } from './ui/material-components.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'
import { disposeMaterialRoot, showTavern } from './ui/mui-runtime.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { StateSource } from './engine/state-store.mjs'
import type { TavernState } from './engine/tavern-schema.mjs'
import type { NativeArea } from './native-area.mjs'
import type { NativeDialogState } from './native-dialog.mjs'

interface ScenePoint {
  readonly x: number
  readonly y: number
}

export interface TavernServices {
  readonly state: StateSource<TavernState>
  readonly send: SendOrder
  readonly pressScene: (area: NativeArea) => void
}

export interface TavernOptions {
  readonly root: HTMLElement
  readonly command: SendOrder
  readonly pointer: (point: ScenePoint, clicks: number) => void
}

interface TavernFrame extends NativeDialogState {
  readonly turn?: unknown
  readonly tavern?: unknown
  readonly tavernHeroes?: unknown
}

export interface MobileTavern {
  readonly update: (frame: TavernFrame) => void
  readonly paint: (source: HTMLCanvasElement) => boolean
}

const TITLE_ID = 'mobile-tavern-title'
const PORTRAIT_SELECTOR = '[data-tavern-portrait]'
const SINGLE_CLICK = 1
const EMPTY_TAVERN: TavernState = {}

function createPanel(): HTMLElement {
  const panel = document.createElement('section')

  panel.className = 'mobile-tavern'
  panel.setAttribute('aria-labelledby', TITLE_ID)

  return panel
}

export function createMobileTavern({
  root,
  command,
  pointer,
}: TavernOptions): MobileTavern {
  const panel = createPanel()
  const state = createStateStore(EMPTY_TAVERN)
  let signature = ''

  function pressScene({
    x: left,
    y: top,
    w: width,
    h: height,
  }: NativeArea): void {
    pointer(
      { x: Math.floor(left + width / 2), y: Math.floor(top + height / 2) },
      SINGLE_CLICK,
    )
  }

  function open(): void {
    required(root.querySelector('.mobile-play'), 'tavern screen').append(panel)
    showTavern(panel, { state, send: command, pressScene })
    useScreenComponents(panel)
  }

  function close(): void {
    if (!panel.isConnected) {
      return
    }

    required(useModalBoundary(panel), 'tavern dialog').setOpen(false)
    disposeMaterialRoot(panel, false)
    panel.remove()
  }

  function receive(frame: TavernFrame): void {
    const { turn, tavern, tavernHeroes } = frame
    const next = JSON.stringify([turn, tavern, tavernHeroes])

    if (next === signature) {
      return
    }

    signature = next
    state.publish(readTavern(frame) ?? state.read())
  }

  function update(frame: TavernFrame): void {
    const active = canCloseTavern(frame)

    root.toggleAttribute('data-mobile-tavern', active)

    if (!active) {
      close()

      return
    }

    receive(frame)

    if (!panel.isConnected) {
      open()
    }
  }

  function paint(source: HTMLCanvasElement): boolean {
    const { tavernHeroes = {} } = state.read()

    for (const canvas of panel.querySelectorAll<HTMLCanvasElement>(
      PORTRAIT_SELECTOR,
    )) {
      const hero = tavernHeroes[String(canvas.dataset['tavernPortrait'])]

      if (hero) {
        paintPortrait(canvas, hero, source)
      }
    }

    return panel.isConnected
  }

  return { update, paint }
}
