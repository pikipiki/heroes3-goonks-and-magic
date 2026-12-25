import { createOrderWait } from './engine/order-wait.mjs'

const constructionLifetime = 10_000
const heroMoveLifetime = 1500

interface TroopSlot {
  readonly id: number
  readonly count: number
}

type Troops = readonly (TroopSlot | null | undefined)[]

interface Recruitment {
  readonly id: number
  readonly name: string
  readonly amount: number
  readonly before: number
}

export const troopCount = (troops: Troops, creature: number) =>
  troops.reduce(
    (total, slot) => (slot?.id === creature ? total + slot.count : total),
    0,
  )

export const createRecruitmentWait = () =>
  createOrderWait<Recruitment, Troops>({
    isObserved: (troops, { id: creature, before, amount }) =>
      troopCount(troops, creature) >= before + amount,
  })

interface LobbyState {
  readonly mode: string
  readonly selectedFaction?: number
  readonly difficulty?: number
}

const createLobbyWait = (setting: 'selectedFaction' | 'difficulty') =>
  createOrderWait<{ readonly value: number }, LobbyState>({
    isAbandoned: ({ mode }) => mode !== 'lobby',
    isObserved: (state, { value }) => state[setting] === value,
  })

export const createFactionWait = () => createLobbyWait('selectedFaction')

export const createDifficultyWait = () => createLobbyWait('difficulty')

interface MapState {
  readonly mode: string
  readonly turn?: boolean
  readonly heroId?: number
  readonly hasPath?: boolean
}

export const createHeroMoveWait = () =>
  createOrderWait<{ readonly heroId: number | undefined }, MapState>({
    lifetime: heroMoveLifetime,
    isAbandoned: ({ mode, turn, heroId }, order) =>
      mode !== 'map' || !turn || heroId !== order.heroId,
    isObserved: ({ hasPath }) => !!hasPath,
  })

interface Building {
  readonly id: number
  readonly name: string
  readonly built?: boolean
}

interface TownState {
  readonly mode: string
  readonly armyTownId?: number
  readonly buildings?: readonly Building[]
}

interface Construction {
  readonly town: number | undefined
  readonly id: number
}

export function finishedBuilding(
  { mode, armyTownId, buildings }: TownState,
  { town, id: wanted }: Construction,
) {
  if (mode !== 'town' || town !== armyTownId) return undefined

  return buildings?.find((building) => building.id === wanted && building.built)
}

export const createConstructionWait = () =>
  createOrderWait<Construction, TownState>({
    lifetime: constructionLifetime,
    isObserved: (state, order) => !!finishedBuilding(state, order),
  })
