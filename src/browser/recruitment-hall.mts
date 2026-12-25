import { readRecruitmentHall } from './engine/state-check.mjs'
import { createHallList } from './recruitment-hall-list.mjs'
import { createHallPanel } from './recruitment-hall-panel.mjs'
import { createHallPictures } from './recruitment-hall-pictures.mjs'
import { createHallSession } from './recruitment-hall-session.mjs'
import { creaturePurchasePrices } from './resource-prices.mjs'
import type { PreviewSource } from './creature-view-paint.mjs'
import type { CreatureViewState } from './creature-view-state.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type {
  OpenBuildings,
  RecruitmentHallServices,
} from './recruitment-hall-session.mjs'
import type { ResourcePrice } from './resource-prices.mjs'

export interface RecruitmentHallOptions {
  readonly root: HTMLElement
  readonly command: SendOrder
  readonly openBuildings: OpenBuildings
}

export interface RecruitmentHall {
  readonly panel: HTMLElement
  readonly update: (frame: CreatureViewState) => void
  readonly paint: (source: PreviewSource) => boolean
  readonly focusUnit: (unitId: number) => void
}

const HALL_MODE = 'fort'
const RECRUIT_ALL_EVENT = 'goonk-recruit-all'
const KEEPING_MODES: ReadonlySet<unknown> = new Set(['creature', 'recruit'])

export function createRecruitmentHall({
  root,
  command,
  openBuildings,
}: RecruitmentHallOptions): RecruitmentHall {
  const view = createHallPanel(root)
  const pictures = createHallPictures(view.panel)
  const list = createHallList(pictures.refresh)
  const session = createHallSession({
    send: command,
    openBuildings,
    recruitAll,
    rememberPlace: list.remember,
  })
  const services: RecruitmentHallServices = {
    state: session.state,
    actions: session.actions,
    pricesOf,
    attachList: list.attach,
    attachPicture: pictures.attach,
  }
  let resourceTypes: unknown
  let signature = ''

  function recruitAll(): void {
    root.dispatchEvent(new CustomEvent(RECRUIT_ALL_EVENT))
  }

  function pricesOf(
    cost: readonly number[],
    quantity: number,
  ): readonly ResourcePrice[] {
    return creaturePurchasePrices({ values: cost, quantity, resourceTypes })
  }

  function leave(mode: string | undefined): void {
    view.close()

    if (signature && !KEEPING_MODES.has(mode)) {
      signature = ''
      session.forget()
      list.forget()
    }
  }

  function receive(frame: CreatureViewState): void {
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

  function update(frame: CreatureViewState): void {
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

  function paint(source: PreviewSource): boolean {
    if (view.isOpen() && !document.hidden) {
      pictures.paint(source)
    }

    return view.isOpen()
  }

  function focusUnit(unitId: number): void {
    if (view.focusForm(unitId)) {
      session.actions.select(unitId)
    }
  }

  return { panel: view.panel, update, paint, focusUnit }
}
