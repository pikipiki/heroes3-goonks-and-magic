import { readWeeklyRecruits } from './engine/state-check.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { gameDate } from './game-calendar.mjs'
import { showWeeklyRecruits } from './ui/mui-runtime.mjs'
import type { StateSource } from './engine/state-store.types.mjs'
import type { WeeklyRecruitsState } from './engine/weekly-recruits-schema.mjs'

export interface WeeklyRecruitsScreenState {
  readonly recruits: WeeklyRecruitsState
  readonly daysLeft: number
  readonly townId: number | undefined
}

export interface WeeklyRecruitsServices {
  readonly state: StateSource<WeeklyRecruitsScreenState>
  readonly chooseTown: (townId: number) => void
}

interface WeeklyRecruitsFrame {
  readonly weeklyRecruitsReady?: unknown
  readonly day?: unknown
  readonly armyTownId?: unknown
  readonly monsterWeekDetails?: unknown
  readonly towns?: unknown
}

export interface WeeklyRecruitsPanel {
  readonly open: (frame: WeeklyRecruitsFrame) => void
  readonly update: (frame: WeeklyRecruitsFrame) => void
}

const NOTHING_RECEIVED: WeeklyRecruitsScreenState = {
  recruits: {},
  daysLeft: 0,
  townId: undefined,
}

function signatureOf(frame: WeeklyRecruitsFrame): string {
  return JSON.stringify([
    frame.weeklyRecruitsReady,
    frame.day,
    frame.armyTownId,
    frame.monsterWeekDetails,
    frame.towns,
  ])
}

export function createWeeklyRecruits(body: Element): WeeklyRecruitsPanel {
  const state = createStateStore(NOTHING_RECEIVED)
  let signature = ''

  function chooseTown(townId: number): void {
    state.publish({ ...state.read(), townId })
  }

  function update(frame: WeeklyRecruitsFrame): void {
    const received = signatureOf(frame)

    if (received === signature) {
      return
    }

    signature = received

    const recruits = readWeeklyRecruits(frame)

    if (recruits) {
      const daysLeft = gameDate(recruits.day)?.untilNextWeek ?? 0

      state.publish({ ...state.read(), recruits, daysLeft })
    }
  }

  function open(frame: WeeklyRecruitsFrame): void {
    signature = ''
    state.publish(NOTHING_RECEIVED)
    update(frame)

    const current = state.read()

    state.publish({ ...current, townId: current.recruits.armyTownId })
    showWeeklyRecruits(body, { state, chooseTown })
  }

  return { open, update }
}
