import { required } from '../required-value.mjs'
import { closeActionDockMenu } from './action-dock.mjs'
import { detachMaterialPanel } from './mui-runtime.mjs'
const defaultWidth = 69
const toolGap = 6
const returnedToMap = new WeakSet()
const sceneWidths = new WeakMap()
export const takeMithrilReturn = (nav) => returnedToMap.delete(nav)
function overlapsOverview(button, tools, overview) {
  const toolsRect = tools.getBoundingClientRect()
  const overRect = overview.getBoundingClientRect()
  const inScene = button.parentElement === tools
  if (inScene && button.offsetWidth) sceneWidths.set(button, button.offsetWidth)
  const projectedRight =
    toolsRect.right +
    (inScene ? 0 : (sceneWidths.get(button) ?? defaultWidth) + toolGap)
  return (
    toolsRect.top < overRect.bottom &&
    toolsRect.bottom > overRect.top &&
    toolsRect.left < overRect.right &&
    projectedRight > overRect.left
  )
}
function leaveMenu(button, nav) {
  if (button.getAttribute('role') !== 'menuitem') return
  const dock = required(nav, 'map navigation')
  closeActionDockMenu(dock)
  returnedToMap.add(dock)
  button.removeAttribute('role')
}
export function dismissMithrilAction(root, button) {
  leaveMenu(button, root.querySelector('.mobile-nav'))
  detachMaterialPanel(button, root)
}
export function placeMithrilAction(root) {
  const button = root.querySelector('button[data-mithril-open]')
  const tools = root.querySelector('.scene-tools')
  const nav = root.querySelector('.mobile-nav')
  const overview = root.querySelector('#mobile-overview')
  if (!button || !tools || !nav) return false
  const overlaps =
    root.dataset.mode === 'map' &&
    !!overview &&
    overlapsOverview(button, tools, overview)
  if (overlaps) {
    if (button.parentElement === tools) nav.append(button)
  } else if (button.parentElement !== tools) {
    leaveMenu(button, nav)
    tools.append(button)
  }
  return overlaps
}
