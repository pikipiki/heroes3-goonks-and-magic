import { findUnit } from './recruitment-stock.mjs'
import type { HallPreview } from './recruitment-hall-preview.mjs'
import type { HallStateStore } from './recruitment-hall-state.mjs'

export interface HallChoiceOptions {
  readonly state: HallStateStore
  readonly preview: HallPreview
  readonly inspect: (unitId: number) => void
}

export interface HallChoice {
  readonly select: (unitId: number) => void
  readonly press: (unitId: number) => void
  readonly forget: () => void
}

interface FormPress {
  readonly unitId: number
  readonly time: number
}

const DOUBLE_PRESS_LIMIT = 450

export function createHallChoice({
  state,
  preview,
  inspect,
}: HallChoiceOptions): HallChoice {
  let lastPress: FormPress | null = null

  function select(unitId: number): void {
    const { families, selectedId } = state.read()
    const unit = findUnit(families, unitId)

    if (!unit || unitId === selectedId) {
      return
    }

    preview.schedule(unit)
    state.change({ selectedId: unitId, amount: 1, typed: null })
  }

  function press(unitId: number): void {
    const time = performance.now()
    const isSecondPress =
      lastPress?.unitId === unitId &&
      time - lastPress.time < DOUBLE_PRESS_LIMIT &&
      state.read().selectedId === unitId

    if (isSecondPress) {
      lastPress = null
      preview.cancel()
      inspect(unitId)
    } else {
      lastPress = { unitId, time }
      select(unitId)
    }
  }

  function forget(): void {
    lastPress = null
    preview.cancel()
  }

  return { select, press, forget }
}
