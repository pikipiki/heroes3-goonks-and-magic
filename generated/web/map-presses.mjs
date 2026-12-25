import { appendChoiceCards } from './choice-cards.mjs'
import { mapOrders } from './engine/game-orders.mjs'
import { heroOrders } from './engine/hero-orders.mjs'
const texts = {
  noHero: 'Select a hero on the map first.',
  noChoice: 'Aucun élément disponible.',
  saved: 'Sauvegarde demandée : Goonk-mobile',
  towns: 'Tes villes',
  partners: 'Choisis un héros pour l’échange',
  castles: 'Choose a castle',
}
const wideCard = 'mobile-card mobile-card--wide'
const canPlay = ({ mode, turn }) => mode === 'map' && turn
const listPresses = (options) => {
  const { body, getState, send, openSheet, closeSheet } = options
  return {
    heroes: () => {
      const { mode, heroName, heroes } = getState()
      const hero = heroes?.[0]
      if (mode !== 'map' || !(heroName || hero)) {
        options.notify(texts.noHero)
        return
      }
      closeSheet()
      if (!heroName && hero) mapOrders.selectHero(send, hero.index)
      options.showHeroArmy()
      heroOrders.open(send)
    },
    towns: () => {
      const towns = getState().towns ?? []
      const [town] = towns
      if (town && towns.length === 1) {
        mapOrders.openTown(send, town.index)
        return
      }
      openSheet('towns', texts.towns)
      if (!town) body.textContent = texts.noChoice
      appendChoiceCards({
        body,
        choices: towns,
        className: wideCard,
        onChoose: ({ index }) => {
          mapOrders.openTown(send, index)
          closeSheet()
        },
      })
    },
  }
}
function canStillMeet({ turn, exchangePartners = [] }, chosen) {
  const isThere = exchangePartners.some((partner) => partner.id === chosen.id)
  return Boolean(turn) && isThere
}
const exchangePress = (options) => () => {
  const { body, getState, send, closeSheet } = options
  const { mode, turn, exchangePartners = [] } = getState()
  const [partner] = exchangePartners
  if (mode !== 'map' || !turn || !partner) return
  if (exchangePartners.length === 1) {
    mapOrders.meetHero(send, partner.id)
    return
  }
  options.openSheet('exchange-partner', texts.partners)
  appendChoiceCards({
    body,
    choices: exchangePartners,
    onChoose: (chosen) => {
      closeSheet()
      if (canStillMeet(getState(), chosen)) mapOrders.meetHero(send, chosen.id)
    },
  })
}
const centerPresses = (options) => {
  const { body, getState, send, resetView, closeSheet } = options
  return {
    center: () => {
      const { mode, worldView } = getState()
      resetView()
      if (mode === 'map' && worldView) {
        mapOrders.leaveWorldView(send)
        return
      }
      mapOrders.centerOnHero(send)
      if (options.isSheetOpen()) closeSheet()
    },
    'center-town': () => {
      const { mode, towns = [] } = getState()
      const [town] = towns
      if (mode !== 'map' || !town) return
      resetView()
      if (towns.length === 1) {
        mapOrders.centerOnTown(send, town.index)
        return
      }
      options.openSheet('town-focus', texts.castles)
      appendChoiceCards({
        body,
        choices: towns,
        onChoose: ({ index }) => {
          mapOrders.centerOnTown(send, index)
          closeSheet()
        },
      })
    },
  }
}
const turnPresses = (options) => {
  const { getState, send } = options
  return {
    move: () => {
      const state = getState()
      if (!canPlay(state) || !state.hasPath) return
      options.forgetMove()
      mapOrders.moveHero(send)
    },
    save: () => {
      if (!canPlay(getState())) return
      mapOrders.openSaveWindow(send)
      options.closeSheet()
      options.notify(texts.saved)
    },
    endturn: () => {
      if (canPlay(getState())) mapOrders.endTurn(send)
    },
  }
}
export const mapPresses = (options) => ({
  ...listPresses(options),
  ...centerPresses(options),
  ...turnPresses(options),
  'hero-exchange': exchangePress(options),
})
