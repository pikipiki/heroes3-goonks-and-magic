import { orderCodes } from './engine/order-codes.mjs'

export interface PreviewUnit {
  readonly id: number
  readonly previewKey?: string | number | null
  readonly previewAtlas?: boolean
}

export interface PreviewState {
  readonly mode: string
  readonly previewUnits?: readonly PreviewUnit[] | null
  readonly fortSelectedId?: number | null | undefined
}

export interface WindowState {
  readonly mode: string
  readonly openTownHall?: boolean
}

export interface HeroTransitionOptions<State extends WindowState> {
  readonly now?: () => number
  readonly timeout?: number
  readonly ready?: (state: State) => boolean
  readonly longestWait?: (state: State) => number
}

export interface HeroTransition<State extends WindowState> {
  begin(currentMode: string | undefined): void
  receive(next: State, currentMode: string | undefined): void
  frame(): boolean
  readonly pending: boolean
}

interface WaitingWindow {
  readonly mode: string | undefined
  readonly until: number
}

const adapted: ReadonlySet<string> = new Set([
  'map',
  'battle',
  'hero',
  'spellbook',
  'fort',
  'recruit',
  'creature',
  'town',
  'campaign-scenario',
  'market',
  'hero-exchange',
  'dialog',
])

const USUAL_WAIT = 350
const spellbookSlot = 17
const openingOrders: ReadonlySet<number> = new Set([
  orderCodes.cancel,
  orderCodes.openTown,
  orderCodes.constructBuilding,
  orderCodes.openDwelling,
  orderCodes.closeRecruitment,
  orderCodes.openBuilding,
  orderCodes.inspectTroop,
  orderCodes.inspectCreature,
  orderCodes.closeCreature,
  orderCodes.selectSpell,
  orderCodes.openFort,
  orderCodes.openHero,
  orderCodes.closeHero,
  orderCodes.inspectTavernHero,
  orderCodes.closeMarket,
  orderCodes.openCommander,
  orderCodes.recruitHero,
  orderCodes.finishExchange,
])

export function opensMobileWindow(action: number, value = 0): boolean {
  return (
    openingOrders.has(action) ||
    (action === orderCodes.aimSpell && value === 0) ||
    (action === orderCodes.pressArtifact && value === spellbookSlot)
  )
}

export function creaturePreviewsReady(
  state: PreviewState,
  rects: { has(key: string | number): boolean } | null | undefined,
): boolean {
  if (!['creature', 'recruit', 'fort'].includes(state.mode)) return true

  let units = state.previewUnits || []
  if (state.mode === 'fort') {
    if (!Number.isInteger(state.fortSelectedId)) return true

    const selected = units.findLast((unit) => unit.id === state.fortSelectedId)
    if (!selected) return false

    units = [selected]
  }

  return units.every(
    (unit) => !unit.previewAtlas || rects?.has(unit.previewKey ?? unit.id),
  )
}

function usualWait(): number {
  return USUAL_WAIT
}

export function createHeroTransition<State extends WindowState>(
  apply: (state: State) => void,
  {
    now = () => performance.now(),
    timeout = 2000,
    ready = () => true,
    longestWait = usualWait,
  }: HeroTransitionOptions<State> = {},
): HeroTransition<State> {
  let pending: State | null = null
  let frames = 0
  let waiting: WaitingWindow | null = null
  let pendingUntil = 0

  return {
    begin(currentMode) {
      if (!waiting) waiting = { mode: currentMode, until: now() + timeout }
    },
    receive(next, currentMode) {
      if (
        waiting &&
        !next.openTownHall &&
        next.mode === waiting.mode &&
        now() < waiting.until
      )
        return

      waiting = null
      if (
        !next.openTownHall &&
        adapted.has(next.mode) &&
        (currentMode !== next.mode || !ready(next))
      ) {
        if (pending?.mode !== next.mode) {
          frames = 0
          pendingUntil = now() + Math.min(timeout, longestWait(next))
        }

        pending = next

        return
      }

      pending = null
      frames = 0
      apply(next)
    },
    frame() {
      if (waiting) {
        if (now() < waiting.until) return true

        waiting = null
      }

      if (!pending) return false

      const timedOut = now() >= pendingUntil
      if (!timedOut && !ready(pending)) {
        frames = 0

        return true
      }

      if (++frames < 2 && !timedOut) return true

      const next = pending
      pending = null
      frames = 0
      apply(next)

      return false
    },
    get pending() {
      return !!pending || !!waiting
    },
  }
}
