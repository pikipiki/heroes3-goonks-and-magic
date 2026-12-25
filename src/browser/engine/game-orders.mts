import { flagOf, orderCodes } from './order-codes.mjs'
import type { SendOrder } from './order-codes.mjs'

const STANDARD_GAME = 0

function openNewGame(send: SendOrder, players = STANDARD_GAME): void {
  send(orderCodes.openNewGame, players)
}

function openCampaigns(send: SendOrder): void {
  send(orderCodes.openCampaigns)
}

function openOnlineLobby(send: SendOrder): void {
  send(orderCodes.openOnlineLobby)
}

export const windowOrders = Object.freeze({
  cancel: (send: SendOrder) => send(orderCodes.cancel),
  confirm: (send: SendOrder) => send(orderCodes.confirm),
})

export const gameOrders = Object.freeze({
  openNewGame,
  openCampaigns,
  startGame: (send: SendOrder) => send(orderCodes.startGame),
  openSavedGames: (send: SendOrder) => send(orderCodes.openSavedGames),
  chooseSave: (send: SendOrder, index: number) =>
    send(orderCodes.chooseSave, index),
  save: (send: SendOrder, saveId: number) => send(orderCodes.saveGame, saveId),
  leaveGame: (send: SendOrder) => send(orderCodes.leaveGame),
  useCheat: (send: SendOrder, cheatId: number) =>
    send(orderCodes.useCheat, cheatId),
  setSoundMuted: (send: SendOrder, muted: boolean) =>
    send(orderCodes.setSoundMuted, flagOf(muted)),
  playSoundSample: (send: SendOrder) =>
    send(orderCodes.setSoundMuted, flagOf(false), flagOf(true)),
  setMovementSpeed: (
    send: SendOrder,
    moveTime: number,
    hideEnemyMoves: boolean,
  ) => send(orderCodes.setMovementSpeed, moveTime, flagOf(hideEnemyMoves)),
})

export const lobbyOrders = Object.freeze({
  chooseMap: (send: SendOrder, index: number) =>
    send(orderCodes.chooseMap, index),
  setRandomMap: (send: SendOrder, values: readonly number[]) =>
    send(orderCodes.setRandomMap, ...values),
  setDifficulty: (send: SendOrder, difficulty: number) =>
    send(orderCodes.setDifficulty, difficulty),
  chooseTown: (send: SendOrder, faction: number) =>
    send(orderCodes.chooseTown, faction),
  setPlayerTown: (send: SendOrder, player: number, faction: number) =>
    send(orderCodes.setPlayerTown, player, faction),
  setPlayerIncome: (send: SendOrder, player: number, income: number) =>
    send(orderCodes.setPlayerIncome, player, income),
  setWogRule: (send: SendOrder, rule: number, value: number) =>
    send(orderCodes.setWogRule, rule, value),
})

export const onlineOrders = Object.freeze({
  open: openOnlineLobby,
  closeLogin: (send: SendOrder) => send(orderCodes.closeOnlineLogin),
  createRoom: (send: SendOrder) => send(orderCodes.createOnlineRoom),
  chooseSave: (send: SendOrder) => send(orderCodes.chooseOnlineSave),
  setTurnLimit: (send: SendOrder, minutes: number) =>
    send(orderCodes.setTurnLimit, minutes),
  allowCheats: (send: SendOrder, allowed: boolean) =>
    send(orderCodes.allowCheats, flagOf(allowed)),
})

function chooseCampaign(send: SendOrder, index: number): void {
  send(orderCodes.chooseCampaign, index)
}

export const campaignOrders = Object.freeze({
  choose: chooseCampaign,
  chooseScenario: (send: SendOrder, scenario: number) =>
    send(orderCodes.chooseCampaignScenario, scenario),
  chooseBonus: (send: SendOrder, bonus: number) =>
    send(orderCodes.chooseCampaignBonus, bonus),
  setDifficulty: (send: SendOrder, difficulty: number) =>
    send(orderCodes.setCampaignDifficulty, difficulty),
  skipScene: (send: SendOrder) => send(orderCodes.skipCampaignScene),
  start: (send: SendOrder) => send(orderCodes.startCampaign),
})

export const mapOrders = Object.freeze({
  moveHero: (send: SendOrder) => send(orderCodes.moveHero),
  endTurn: (send: SendOrder) => send(orderCodes.endTurn),
  selectHero: (send: SendOrder, index: number) =>
    send(orderCodes.selectHero, index),
  openTown: (send: SendOrder, index: number) =>
    send(orderCodes.openTown, index),
  centerOnHero: (send: SendOrder) => send(orderCodes.centerOnHero),
  centerOnTown: (send: SendOrder, index: number) =>
    send(orderCodes.centerOnTown, index),
  leaveWorldView: (send: SendOrder) => send(orderCodes.leaveWorldView),
  meetHero: (send: SendOrder, heroId: number) =>
    send(orderCodes.meetHero, heroId),
  openSaveWindow: (send: SendOrder) => send(orderCodes.openSaveWindow),
})
