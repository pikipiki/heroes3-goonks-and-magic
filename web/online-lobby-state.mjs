import { getLanguage } from './locale-state.mjs'
export const answerLimit = 6000
export const createSession = () => ({
  state: {},
  page: '',
  classicMode: false,
  sending: '',
  answerDeadline: Infinity,
  limit: 2,
  privateRoom: true,
  loadGame: false,
  roomView: '',
  pendingScenario: undefined,
  defaultScenario: false,
  requested: new Map(),
})
export const translate = (english, french) =>
  getLanguage() === 'fr' ? french : english
export const viewOf = ({ page, roomView }) =>
  page === 'match' && roomView ? roomView : page
export function changePage(session, page) {
  session.answerDeadline = Infinity
  session.sending = ''
  session.roomView = ''
  session.pendingScenario = undefined
  session.defaultScenario = false
  session.requested.clear()
  if (!page) session.classicMode = false
  if (page === 'create') {
    session.limit = 2
    session.privateRoom = true
    session.loadGame = false
  }
  session.page = page
}
export function forgetAnswer(session) {
  session.answerDeadline = Infinity
  session.sending = ''
  session.pendingScenario = undefined
}
