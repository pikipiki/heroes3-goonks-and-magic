import { tavernOrders } from './engine/town-orders.mjs'
import { closestTarget } from './closest-target.mjs'
import type { TavernState } from './tavern-markup.mjs'

export interface TavernOrders {
  readonly command: (action: number, value?: number, hero?: number) => void
  readonly pointer: (
    point: { readonly x: number; readonly y: number },
    clicks: number,
  ) => void
}

function recruit(
  index: string,
  { tavernHeroes }: TavernState,
  { command }: TavernOrders,
) {
  const heroId = tavernHeroes?.[index]?.id
  if (typeof heroId === 'number' && Number.isInteger(heroId))
    tavernOrders.recruitHero(command, Number(index), heroId)
}

function openExtra(
  extra: 'thievesGuild' | 'invite',
  { tavern }: TavernState,
  { pointer }: TavernOrders,
) {
  const area = tavern?.[extra]
  if (!area) return

  const point = {
    x: Math.floor(area.x + area.w / 2),
    y: Math.floor(area.y + area.h / 2),
  }
  pointer(point, 1)
}

export function pressTavern(
  event: Event,
  state: TavernState,
  orders: TavernOrders,
): void {
  const button = closestTarget<HTMLButtonElement>(event, 'button')
  if (!button || button.disabled) return

  const { tavernEquipment, tavernRecruit, tavernExtra } = button.dataset
  if (button.hasAttribute('data-tavern-close'))
    tavernOrders.close(orders.command)
  else if (
    tavernEquipment !== undefined &&
    state.tavernHeroes?.[tavernEquipment]
  )
    tavernOrders.inspectHero(orders.command, Number(tavernEquipment))
  else if (
    tavernRecruit !== undefined &&
    state.turn &&
    state.tavern?.canRecruit
  )
    recruit(tavernRecruit, state, orders)
  else if (tavernExtra === 'thievesGuild' || tavernExtra === 'invite')
    openExtra(tavernExtra, state, orders)
}
