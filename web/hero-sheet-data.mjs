import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
export const armySlotNumbers = [0, 1, 2, 3, 4, 5, 6]
export const isFrench = () => getLanguage() === 'fr'
export const translated = (english, french) => (isFrench() ? french : english)
export const createHeroSession = () => ({
  state: {},
  tab: 'worn',
  selected: null,
  armySlot: null,
  splitActive: false,
  splitAmount: 1,
  destination: null,
  confirming: false,
  henchmanPending: null,
})
export function clearSelection(session) {
  session.selected = null
  session.armySlot = null
  session.splitActive = false
}
export const heroOf = ({ state }) => state.heroWindow || {}
export const heroIdOf = ({ state }) =>
  required(state.heroWindow, 'hero window').id
export const isOwned = ({ owned }) => owned !== false
export function heroArmyOf({ state }) {
  const { id: heroId, name } = state.heroWindow || {}
  const armies = state.armies || []
  if (Number.isInteger(heroId)) return armies.find((army) => army.id === heroId)
  return armies.find((army) => army.name === name) || armies[0]
}
export function selectedTroop({ armySlot }, army) {
  return armySlot === null ? null : (army?.slots?.[armySlot] ?? null)
}
export function listedArtifacts({ state, tab }) {
  if (tab === 'worn') return state.heroWindow?.slots || []
  return (tab === 'backpack' && state.heroWindow?.backpack) || []
}
export const canPlaceArtifact = ({ state }) =>
  !!state.turn &&
  state.heroWindow?.owned !== false &&
  !!state.heroWindow?.picked
export const destinationOf = (session) =>
  canPlaceArtifact(session)
    ? listedArtifacts(session).find(
        ({ allowed, slot }) => slot === session.destination && allowed,
      )
    : undefined
