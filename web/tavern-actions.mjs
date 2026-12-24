import { tavernOrders } from './engine/town-orders.mjs'
import { closestTarget } from './closest-target.mjs'
function recruit(index, { tavernHeroes }, { command }) {
  const heroId = tavernHeroes?.[index]?.id
  if (typeof heroId === 'number' && Number.isInteger(heroId))
    tavernOrders.recruitHero(command, Number(index), heroId)
}
function openExtra(extra, { tavern }, { pointer }) {
  const area = tavern?.[extra]
  if (!area) return
  const point = {
    x: Math.floor(area.x + area.w / 2),
    y: Math.floor(area.y + area.h / 2),
  }
  pointer(point, 1)
}
export function pressTavern(event, state, orders) {
  const button = closestTarget(event, 'button')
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
