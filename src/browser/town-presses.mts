import type { PressTable } from './button-presses.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import { recruitmentOrders, townOrders } from './engine/town-orders.mjs'
import { canViewWeeklyRecruits } from './game-calendar.mjs'

interface PressedBuilding {
  readonly id: number
  readonly key?: string | number
  readonly built?: boolean
  readonly state?: number
}

export interface TownPressState {
  readonly mode: string
  readonly turn?: boolean
  readonly buildings?: readonly PressedBuilding[]
  readonly recruitUnit?: { readonly id: number; readonly name: string } | null
  readonly recruitMaximum?: number
}

export interface Recruit {
  readonly id: number
  readonly name: string
  readonly amount: number
}

export interface TownPressOptions {
  readonly getState: () => TownPressState
  readonly getRecruitAmount: () => number
  readonly send: SendOrder
  readonly notify: (message: string) => void
  readonly onRecruit: (recruit: Recruit) => void
  readonly onRecruitCancelled: () => void
  readonly onRecruitAll: () => void
  readonly isSheetOpen: () => boolean
  readonly showWeeklyRecruits: () => void
}

const forbidden = 2
const guilds = new Set([
  'mageGuild1',
  'mageGuild2',
  'mageGuild3',
  'mageGuild4',
  'mageGuild5',
])
const markets = new Set(['marketplace'])
const notices = {
  missing: 'Build this structure first.',
  forbiddenTavern: 'La taverne est interdite dans cette ville.',
  missingTavern: 'Construis une taverne pour recruter des héros.',
}

const nameOf = ({ key }: PressedBuilding) => String(key).replace(/^.*:/u, '')

const buildingPresses = ({
  getState,
  send,
  notify,
}: TownPressOptions): PressTable => {
  const builtAmong = (names: ReadonlySet<string>) =>
    getState().buildings?.filter(
      (building) => building.built && names.has(nameOf(building)),
    ) ?? []

  const openLast = (names: ReadonlySet<string>) => () => {
    const building = builtAmong(names).at(-1)
    if (building) townOrders.openBuilding(send, building.id)
    else notify(notices.missing)
  }

  return {
    'town-blacksmith': () => {
      const [building] = builtAmong(new Set(['blacksmith']))
      if (building) townOrders.openBuilding(send, building.id)
    },
    'town-fort': () => townOrders.openFort(send),
    'hire-commander': () => townOrders.hireCommander(send),
    'town-guild': openLast(guilds),
    'town-market': openLast(markets),
    'recruit-heroes': () => {
      const { mode, buildings } = getState()
      const tavern = buildings?.find(
        (building) => nameOf(building) === 'tavern',
      )
      if (mode === 'town' && tavern?.built)
        townOrders.openBuilding(send, tavern.id)
      else if (tavern?.state === forbidden) notify(notices.forbiddenTavern)
      else notify(notices.missingTavern)
    },
  }
}

const recruitPresses = (options: TownPressOptions): PressTable => {
  const { getState, send, notify } = options

  return {
    'confirm-recruit-all': options.onRecruitAll,
    'weekly-recruits': () => {
      if (!options.isSheetOpen() && canViewWeeklyRecruits(getState()))
        options.showWeeklyRecruits()
    },
    'confirm-recruit': () => {
      const { turn, recruitUnit, recruitMaximum } = getState()
      if (!turn) return

      const amount = options.getRecruitAmount()
      const refused =
        !Number.isInteger(amount) ||
        amount < 1 ||
        amount > Number(recruitMaximum)
      if (!recruitUnit || refused) {
        notify(`Choisis une quantité entre 1 et ${recruitMaximum}`)

        return
      }

      options.onRecruit({
        id: recruitUnit.id,
        name: recruitUnit.name,
        amount,
      })
      recruitmentOrders.setAmount(send, amount)
      recruitmentOrders.confirm(send)
    },
    'max-recruit': () =>
      recruitmentOrders.setAmount(send, getState().recruitMaximum ?? 0),
    'cancel-recruit': () => {
      options.onRecruitCancelled()
      recruitmentOrders.close(send)
    },
  }
}

export const townPresses = (options: TownPressOptions): PressTable => ({
  ...buildingPresses(options),
  ...recruitPresses(options),
})
