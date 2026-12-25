import { readRecruitmentHall } from './engine/state-check.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { recruitmentOrders } from './engine/town-orders.mjs'
import { createBatchAnswer } from './recruitment-batch-answer.mjs'
import { recruitedRows, recruitRows } from './recruitment-batch-rows.mjs'
import { required } from './required-value.mjs'
import { showRecruitmentBatch } from './ui/mui-runtime.mjs'
import { uiText } from './ui/primitives.mjs'
const HALL_MODE = 'fort'
const RECRUIT_ALL_EVENT = 'goonk-recruit-all'
const QUESTION_SHEET = 'recruit-all'
const RESULT_SHEET = 'recruitment-summary'
const LEAVING_MODES = new Set(['menu', 'lobby', 'load'])
export function createRecruitmentBatch({
  root,
  body,
  getState,
  openSheet,
  closeSheet,
  command,
  pictureOf,
}) {
  const state = createStateStore({
    step: 'question',
    rows: [],
  })
  const services = {
    state,
    sheet: required(body.closest('.mobile-sheet'), 'recruitment sheet'),
    pictureOf,
    confirm,
    close: closeSheet,
  }
  const answer = createBatchAnswer(finish)
  function readyHall() {
    const frame = getState()
    return frame.turn && !answer.expected() ? readRecruitmentHall(frame) : null
  }
  function show(name, title, screen) {
    openSheet(name, title)
    state.publish(screen)
    showRecruitmentBatch(body, services)
  }
  function finish() {
    const frame = getState()
    const hall = frame.mode === HALL_MODE ? readRecruitmentHall(frame) : null
    const rows = answer.expected()
    answer.rest()
    if (!rows || !hall) {
      return
    }
    answer.forget()
    if (root.dataset['sheet'] === QUESTION_SHEET) {
      show(RESULT_SHEET, uiText('Recruited creatures', 'Créatures recrutées'), {
        step: 'result',
        rows: recruitedRows(rows, hall),
      })
    }
  }
  function askPlayer() {
    const hall = readyHall()
    if (hall) {
      show(
        QUESTION_SHEET,
        uiText('Recruit all creatures', 'Recruter toutes les créatures'),
        { step: 'question', rows: recruitRows(hall) },
      )
    }
  }
  function confirm() {
    const hall = readyHall()
    if (hall) {
      answer.start(recruitRows(hall))
      state.publish({ ...state.read(), step: 'waiting' })
      recruitmentOrders.recruitAll(command)
    }
  }
  function update(frame) {
    if (LEAVING_MODES.has(frame.mode)) {
      answer.forget()
    } else if (frame.mode === HALL_MODE) {
      answer.follow(frame)
    }
  }
  root.addEventListener(RECRUIT_ALL_EVENT, askPlayer)
  return { update }
}
