import { readRecruitmentHall } from './engine/state-check.mjs'
import { createHallList } from './recruitment-hall-list.mjs'
import { createHallPanel } from './recruitment-hall-panel.mjs'
import { createHallPictures } from './recruitment-hall-pictures.mjs'
import { createHallSession } from './recruitment-hall-session.mjs'
import { creaturePurchasePrices } from './resource-prices.mjs'
const HALL_MODE = 'fort'
const RECRUIT_ALL_EVENT = 'goonk-recruit-all'
const KEEPING_MODES = new Set(['creature', 'recruit'])
export function createRecruitmentHall({ root, command, openBuildings }) {
  const view = createHallPanel(root)
  const pictures = createHallPictures(view.panel)
  const list = createHallList(pictures.refresh)
  const session = createHallSession({
    send: command,
    openBuildings,
    recruitAll,
    rememberPlace: list.remember,
  })
  const services = {
    state: session.state,
    actions: session.actions,
    pricesOf,
    attachList: list.attach,
    attachPicture: pictures.attach,
  }
  let resourceTypes
  let signature = ''
  function recruitAll() {
    root.dispatchEvent(new CustomEvent(RECRUIT_ALL_EVENT))
  }
  function pricesOf(cost, quantity) {
    return creaturePurchasePrices({ values: cost, quantity, resourceTypes })
  }
  function leave(mode) {
    view.close()
    if (signature && !KEEPING_MODES.has(mode)) {
      signature = ''
      session.forget()
      list.forget()
    }
  }
  function receive(frame) {
    const hall = readRecruitmentHall(frame)
    const next = JSON.stringify(hall)
    resourceTypes = frame.resourceTypes
    if (hall && next !== signature) {
      signature = next
      session.receive(hall)
    } else {
      session.settle()
    }
  }
  function update(frame) {
    if (frame.mode !== HALL_MODE) {
      leave(frame.mode)
      return
    }
    pictures.receive(frame)
    receive(frame)
    if (view.isOpen()) {
      list.resize()
    } else {
      view.open(services)
      list.resize()
      list.restore()
    }
  }
  function paint(source) {
    if (view.isOpen() && !document.hidden) {
      pictures.paint(source)
    }
    return view.isOpen()
  }
  function focusUnit(unitId) {
    if (view.focusForm(unitId)) {
      session.actions.select(unitId)
    }
  }
  return { panel: view.panel, update, paint, focusUnit }
}
