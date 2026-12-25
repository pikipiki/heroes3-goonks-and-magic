import { readHillFort } from './engine/state-check.mjs'
import { createStateStore } from './engine/state-store.mjs'
import {
  choiceAfter,
  EMPTY_CHOICE,
  selectionMask,
  toggleAllTroops,
  toggleTroop,
} from './hill-fort-choice.mjs'
import { drawNativeArea } from './native-area.mjs'
import { required } from './required-value.mjs'
import { resourcePrices } from './resource-prices.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'
import { disposeMaterialRoot, showHillFort } from './ui/mui-runtime.mjs'
import type { HillFortState } from './engine/hill-fort-schema.mjs'
import type { StateSource, StateStore } from './engine/state-store.types.mjs'
import type { FortSession } from './hill-fort-choice.types.mjs'
import type { ResourcePrice } from './resource-prices.types.mjs'

export type HillFortCommand = (
  action: number,
  mask: number,
  hash: number,
  token: number,
) => void

export interface HillFortActions {
  readonly toggleTroop: (slot: number) => void
  readonly toggleAll: () => void
  readonly upgrade: () => void
  readonly cancel: () => void
  readonly close: () => void
}

export interface HillFortServices {
  readonly state: StateSource<FortSession>
  readonly actions: HillFortActions
  readonly pricesOf: (cost: readonly number[]) => readonly ResourcePrice[]
}

export interface HillFortFrame {
  readonly windowToken?: unknown
  readonly turn?: unknown
  readonly resources?: unknown
  readonly resourceTypes?: unknown
  readonly hillFort?: unknown
  readonly hillFortOperation?: unknown
}

export interface HillFortOptions {
  readonly root: HTMLElement
  readonly command: HillFortCommand
}

export interface HillFort {
  readonly update: (frame: HillFortFrame) => void
  readonly paint: (source: HTMLCanvasElement) => boolean
}

const UPGRADE_ACTION = 1
const CLOSE_ACTION = 2
const NOTHING = 0
const TITLE_ID = 'hill-fort-title'
const MODAL = {
  name: 'hill-fort',
  modal: true,
  close: '.ui-screen-header .ui-icon-button',
}

function createPanel(): HTMLElement {
  const panel = document.createElement('section')

  panel.className = 'hill-fort'
  panel.setAttribute('aria-labelledby', TITLE_ID)

  return panel
}

function createActions(
  state: StateStore<FortSession>,
  command: HillFortCommand,
): HillFortActions {
  function change(next: Partial<FortSession>): void {
    state.publish({ ...state.read(), outcome: null, ...next })
  }

  function chooseTroop(slot: number): void {
    change({ selected: toggleTroop(state.read(), slot) })
  }

  function toggleAll(): void {
    change({ selected: toggleAllTroops(state.read()) })
  }

  function cancel(): void {
    change({ confirming: false })
  }

  function upgrade(): void {
    const { fort, selected, confirming } = state.read()
    const { hash } = fort.hillFort

    if (!confirming) {
      change({ confirming: true })

      return
    }

    change({ pending: hash })
    command(UPGRADE_ACTION, selectionMask(selected), hash, fort.windowToken)
  }

  function close(): void {
    command(CLOSE_ACTION, NOTHING, NOTHING, state.read().fort.windowToken)
  }

  return { toggleTroop: chooseTroop, toggleAll, upgrade, cancel, close }
}

function describeFrame({
  windowToken,
  turn,
  resources,
  hillFort,
  hillFortOperation,
}: HillFortFrame): string {
  return JSON.stringify({
    windowToken,
    turn,
    resources,
    hillFort,
    hillFortOperation,
  })
}

export function createHillFort({ root, command }: HillFortOptions): HillFort {
  const panel = createPanel()
  let state: StateStore<FortSession> | null = null
  let resourceTypes: unknown
  let signature = ''

  function pricesOf(cost: readonly number[]): readonly ResourcePrice[] {
    return resourcePrices({ values: cost, resourceTypes })
  }

  function open(fort: HillFortState): void {
    state = createStateStore<FortSession>({ ...EMPTY_CHOICE, fort })
    root.dataset['hillFort'] = 'true'
    required(root.querySelector('.mobile-play'), 'game area').append(panel)
    showHillFort(panel, {
      state,
      actions: createActions(state, command),
      pricesOf,
    })
    useModalBoundary(panel, MODAL)
  }

  function close(): void {
    signature = ''

    if (!state) {
      return
    }

    state = null
    delete root.dataset['hillFort']
    required(useModalBoundary(panel, MODAL), 'hill fort').setOpen(false)
    disposeMaterialRoot(panel, false)
    panel.remove()
  }

  function receive(fort: HillFortState): void {
    if (state) {
      state.publish({ ...choiceAfter(state.read(), fort), fort })
    } else {
      open(fort)
    }
  }

  function update(frame: HillFortFrame): void {
    if (!frame.hillFort) {
      close()

      return
    }

    const next = describeFrame(frame)

    if (next === signature) {
      return
    }

    const fort = readHillFort(JSON.parse(next))

    signature = next
    resourceTypes = frame.resourceTypes

    if (fort) {
      receive(fort)
    }
  }

  function paint(source: HTMLCanvasElement): boolean {
    if (!state) {
      return false
    }

    for (const { slot, rect } of state.read().fort.hillFort.units) {
      const canvas = panel.querySelector<HTMLCanvasElement>(
        `[data-hill-fort-art="${slot}"]`,
      )

      if (canvas && rect) {
        drawNativeArea(canvas, source, rect)
      }
    }

    return true
  }

  return { update, paint }
}
