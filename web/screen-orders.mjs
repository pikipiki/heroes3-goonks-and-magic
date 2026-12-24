import { createOrderWait } from './engine/order-wait.mjs'
const constructionLifetime = 10_000
const heroMoveLifetime = 1500
export const troopCount = (troops, creature) =>
  troops.reduce(
    (total, slot) => (slot?.id === creature ? total + slot.count : total),
    0,
  )
export const createRecruitmentWait = () =>
  createOrderWait({
    isObserved: (troops, { id: creature, before, amount }) =>
      troopCount(troops, creature) >= before + amount,
  })
const createLobbyWait = (setting) =>
  createOrderWait({
    isAbandoned: ({ mode }) => mode !== 'lobby',
    isObserved: (state, { value }) => state[setting] === value,
  })
export const createFactionWait = () => createLobbyWait('selectedFaction')
export const createDifficultyWait = () => createLobbyWait('difficulty')
export const createHeroMoveWait = () =>
  createOrderWait({
    lifetime: heroMoveLifetime,
    isAbandoned: ({ mode, turn, heroId }, order) =>
      mode !== 'map' || !turn || heroId !== order.heroId,
    isObserved: ({ hasPath }) => !!hasPath,
  })
export function finishedBuilding(
  { mode, armyTownId, buildings },
  { town, id: wanted },
) {
  if (mode !== 'town' || town !== armyTownId) return undefined
  return buildings?.find((building) => building.id === wanted && building.built)
}
export const createConstructionWait = () =>
  createOrderWait({
    lifetime: constructionLifetime,
    isObserved: (state, order) => !!finishedBuilding(state, order),
  })
