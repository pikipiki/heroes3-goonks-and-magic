import type { SendOrder } from './engine/order-codes.mjs'
import type { RecruitmentHallState } from './engine/recruitment-hall-schema.mjs'
import type { StateSource } from './engine/state-store.types.mjs'
import type { HallScreenState } from './recruitment-hall-state.types.mjs'
import type { ResourcePrice } from './resource-prices.types.mjs'

export interface HallActions {
  readonly select: (unitId: number) => void
  readonly press: (unitId: number) => void
  readonly inspect: (unitId: number) => void
  readonly changeAmount: (amount: number) => void
  readonly typeAmount: (typed: string) => void
  readonly leaveAmount: () => void
  readonly purchase: () => void
  readonly unlock: () => void
  readonly recruitAll: () => void
  readonly close: () => void
}

export type PriceCreature = (
  cost: readonly number[],
  quantity: number,
) => readonly ResourcePrice[]

export interface RecruitmentHallServices {
  readonly state: StateSource<HallScreenState>
  readonly actions: HallActions
  readonly pricesOf: PriceCreature
  readonly attachList: (list: HTMLElement) => () => void
  readonly attachPicture: (canvas: HTMLCanvasElement) => () => void
}

export type OpenBuildings = (
  buildingId: number,
  name: string | null | undefined,
  unitId: number,
) => void

export interface HallSessionOptions {
  readonly send: SendOrder
  readonly openBuildings: OpenBuildings
  readonly recruitAll: () => void
  readonly rememberPlace: () => void
}

export interface HallSession {
  readonly state: StateSource<HallScreenState>
  readonly actions: HallActions
  readonly receive: (hall: RecruitmentHallState) => void
  readonly settle: () => void
  readonly forget: () => void
}
