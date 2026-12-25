import { flagOf, orderCodes } from './order-codes.mjs'
const STANDARD_GAME = 0
function openNewGame(send, players = STANDARD_GAME) {
  send(orderCodes.openNewGame, players)
}
function openCampaigns(send) {
  send(orderCodes.openCampaigns)
}
function openOnlineLobby(send) {
  send(orderCodes.openOnlineLobby)
}
export const windowOrders = Object.freeze({
  cancel: (send) => send(orderCodes.cancel),
  confirm: (send) => send(orderCodes.confirm),
})
export const gameOrders = Object.freeze({
  openNewGame,
  openCampaigns,
  startGame: (send) => send(orderCodes.startGame),
  openSavedGames: (send) => send(orderCodes.openSavedGames),
  chooseSave: (send, index) => send(orderCodes.chooseSave, index),
  save: (send, saveId) => send(orderCodes.saveGame, saveId),
  leaveGame: (send) => send(orderCodes.leaveGame),
  useCheat: (send, cheatId) => send(orderCodes.useCheat, cheatId),
  setSoundMuted: (send, muted) => send(orderCodes.setSoundMuted, flagOf(muted)),
  playSoundSample: (send) =>
    send(orderCodes.setSoundMuted, flagOf(false), flagOf(true)),
  setMovementSpeed: (send, moveTime, hideEnemyMoves) =>
    send(orderCodes.setMovementSpeed, moveTime, flagOf(hideEnemyMoves)),
})
export const lobbyOrders = Object.freeze({
  chooseMap: (send, index) => send(orderCodes.chooseMap, index),
  setRandomMap: (send, values) => send(orderCodes.setRandomMap, ...values),
  setDifficulty: (send, difficulty) =>
    send(orderCodes.setDifficulty, difficulty),
  chooseTown: (send, faction) => send(orderCodes.chooseTown, faction),
  setPlayerTown: (send, player, faction) =>
    send(orderCodes.setPlayerTown, player, faction),
  setPlayerIncome: (send, player, income) =>
    send(orderCodes.setPlayerIncome, player, income),
  setWogRule: (send, rule, value) => send(orderCodes.setWogRule, rule, value),
})
export const onlineOrders = Object.freeze({
  open: openOnlineLobby,
  closeLogin: (send) => send(orderCodes.closeOnlineLogin),
  createRoom: (send) => send(orderCodes.createOnlineRoom),
  chooseSave: (send) => send(orderCodes.chooseOnlineSave),
  setTurnLimit: (send, minutes) => send(orderCodes.setTurnLimit, minutes),
  allowCheats: (send, allowed) => send(orderCodes.allowCheats, flagOf(allowed)),
})
function chooseCampaign(send, index) {
  send(orderCodes.chooseCampaign, index)
}
export const campaignOrders = Object.freeze({
  choose: chooseCampaign,
  chooseScenario: (send, scenario) =>
    send(orderCodes.chooseCampaignScenario, scenario),
  chooseBonus: (send, bonus) => send(orderCodes.chooseCampaignBonus, bonus),
  setDifficulty: (send, difficulty) =>
    send(orderCodes.setCampaignDifficulty, difficulty),
  skipScene: (send) => send(orderCodes.skipCampaignScene),
  start: (send) => send(orderCodes.startCampaign),
})
export const mapOrders = Object.freeze({
  moveHero: (send) => send(orderCodes.moveHero),
  endTurn: (send) => send(orderCodes.endTurn),
  selectHero: (send, index) => send(orderCodes.selectHero, index),
  openTown: (send, index) => send(orderCodes.openTown, index),
  centerOnHero: (send) => send(orderCodes.centerOnHero),
  centerOnTown: (send, index) => send(orderCodes.centerOnTown, index),
  leaveWorldView: (send) => send(orderCodes.leaveWorldView),
  meetHero: (send, heroId) => send(orderCodes.meetHero, heroId),
  openSaveWindow: (send) => send(orderCodes.openSaveWindow),
})
