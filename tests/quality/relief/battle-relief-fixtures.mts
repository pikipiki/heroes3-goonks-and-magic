import { vi } from 'vitest'

import { createBattleRelief } from '../../../generated/web/battle-relief.mjs'
import {
  reliefPreferences,
  saveReliefPreferences,
} from '../../../generated/web/relief-preferences.mjs'
import { createPixels } from './battle-fixtures.mts'
import { createFakeContext } from './graphics-fixtures.mts'

import type { Mock } from 'vitest'
import type {
  BattleReliefModule,
  BattleReliefView,
} from '../../../src/browser/battle-relief.types.mts'
import type { BattlePoint } from '../../../src/browser/battle-state.mts'
import type {
  BattlePlacement,
  ReliefBattle,
  ReliefBattleOptions,
} from '../../../src/browser/relief/contracts/battle.types.mts'
import type { ReliefChoice } from '../../../src/browser/relief-preferences.types.mts'

interface CanvasElementDouble {
  readonly prototype: { getContext(): object | null }
}

declare const HTMLCanvasElement: CanvasElementDouble

function keepPoint(point: BattlePoint): BattlePoint {
  return point
}

export const PLACEMENT: BattlePlacement = {
  scale: 0.7,
  left: 0,
  top: 0,
  areas: [],
  project: keepPoint,
  unproject: keepPoint,
}
export const STATE = {
  day: 9,
  activeStack: 4,
  battleCells: [
    { hex: 5, x: 102, y: 280, reachable: true },
    { hex: 6, x: 146, y: 280 },
  ],
  battleUnits: [{ stackId: 4, x: 102, y: 280, occupied: [5] }],
}

export function choose(choice: ReliefChoice): void {
  saveReliefPreferences({ ...reliefPreferences(), choice })
}

function createCanvas(pixels?: ImageData): HTMLCanvasElement {
  const canvas = document.createElement('canvas')

  return pixels ? Object.assign(canvas, { goonkPixels: pixels }) : canvas
}

function paintNothing(): readonly number[] {
  return [0, 0, 0, 0]
}

function readDensity(): object {
  return { a: 2, d: 2 }
}

export function prepareBattle(): void {
  const { context } = createFakeContext({
    canvas: { ownerDocument: document },
    getTransform: readDensity,
  })

  choose('high')
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)
}

export function clearBattle(): void {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  localStorage.clear()
  document.body.replaceChildren()
}

interface OpenedRelief {
  readonly area: HTMLElement
  readonly scene: HTMLCanvasElement
  readonly view: BattleReliefView
  readonly relief: ReturnType<typeof createBattleRelief>
  readonly load: Mock<() => Promise<BattleReliefModule>>
  readonly place: Mock<() => BattlePlacement>
  readonly rest: Mock
  readonly close: Mock
  readonly ready: () => Promise<ReliefBattleOptions>
}

export function openRelief(failure?: Error): OpenedRelief {
  const area = document.createElement('div')
  const scene = createCanvas()
  const opened: ReliefBattleOptions[] = []
  const wake = vi.fn()
  const rest = vi.fn()
  const close = vi.fn()
  const place = vi.fn(() => PLACEMENT)

  function isReady(): boolean {
    return true
  }

  function openReliefBattle(options: ReliefBattleOptions): ReliefBattle {
    opened.push(options)

    return { place, wake, rest, close, isReady }
  }

  const load = vi.fn((): Promise<BattleReliefModule> => {
    return failure
      ? Promise.reject(failure)
      : Promise.resolve({ openReliefBattle })
  })

  area.append(scene)
  document.body.append(area)

  const view: BattleReliefView = {
    scene,
    width: 390,
    height: 656,
    state: STATE,
    selected: null,
    planes: {
      background: createCanvas(),
      ground: createCanvas(),
      effects: createCanvas(createPixels(4, 3, paintNothing)),
      version: 7,
    },
    atlas: createCanvas(),
    atlasVersion: 1,
    sprites: [
      {
        bounds: {
          stackId: 4,
          x: 90,
          y: 210,
          w: 40,
          h: 76,
          renderX: 102,
          renderY: 280,
        },
        place: { x: 104, y: 280 },
        index: 9,
      },
    ],
    isActing: false,
    action: undefined,
    isWide: false,
    isClose: false,
    fighting: [4, undefined],
  }
  const relief = createBattleRelief(load)

  async function ready(): Promise<ReliefBattleOptions> {
    return vi.waitFor(() => {
      const [options] = opened

      if (!options) {
        throw new Error('The 3D battle is not open yet')
      }

      return options
    })
  }

  return { area, scene, view, relief, load, place, rest, close, ready }
}
