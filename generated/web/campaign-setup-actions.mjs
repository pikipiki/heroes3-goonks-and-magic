import { campaignOrders, windowOrders } from './engine/game-orders.mjs'
export function createActions(state, send) {
  function leave() {
    windowOrders.cancel(send)
  }
  function skipIntroduction() {
    campaignOrders.skipScene(send)
  }
  function chooseChapter(chapterId) {
    campaignOrders.chooseScenario(send, chapterId)
    state.publish({ ...state.read(), requested: chapterId })
  }
  function chooseBonus(bonusId) {
    campaignOrders.chooseBonus(send, bonusId)
  }
  function chooseDifficulty(level) {
    campaignOrders.setDifficulty(send, level)
  }
  function start() {
    state.publish({ ...state.read(), starting: true })
    campaignOrders.start(send)
  }
  return {
    leave,
    skipIntroduction,
    chooseChapter,
    chooseBonus,
    chooseDifficulty,
    start,
  }
}
