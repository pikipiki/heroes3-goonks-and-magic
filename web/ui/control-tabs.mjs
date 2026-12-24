export const tabSelector =
  '[data-hero-tab],[data-school],[data-building-tab],[data-guild-level]'
const tabKeys = ['ArrowLeft', 'ArrowRight', 'Home', 'End']
const tabGroups = new WeakSet()
function nextIndex(key, current, count) {
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  return (current + (key === 'ArrowLeft' ? -1 : 1) + count) % count
}
function moveBetweenTabs(event, container, selector) {
  const tabs = [...container.querySelectorAll(selector)]
  const isTarget = (button) => button === event.target
  if (!tabKeys.includes(event.key) || !tabs.some(isTarget)) return
  const items = tabs.filter((button) => !button.disabled)
  const next =
    items[nextIndex(event.key, items.findIndex(isTarget), items.length)]
  event.preventDefault()
  event.stopPropagation()
  next?.focus({ preventScroll: true })
  next?.click()
}
function describeTab(button, mixed) {
  button.classList.add('ui-tab')
  button.setAttribute('role', mixed ? 'button' : 'tab')
  const selected = button.getAttribute('aria-pressed') === 'true'
  if (mixed) button.removeAttribute('aria-selected')
  else button.setAttribute('aria-selected', String(selected))
  button.tabIndex = selected ? 0 : -1
}
export function useTabs(container, selector = tabSelector) {
  if (container.closest('.MuiTabs-root')) return
  const buttons = [...container.querySelectorAll(selector)]
  const [first] = buttons
  if (!first) return
  container.classList.add('ui-tabs')
  const mixed = [...container.children].some(
    (child) => child.tagName === 'BUTTON' && !child.matches(selector),
  )
  container.setAttribute('role', mixed ? 'toolbar' : 'tablist')
  for (const button of buttons) describeTab(button, mixed)
  if (!buttons.some((button) => button.tabIndex === 0)) first.tabIndex = 0
  if (tabGroups.has(container)) return
  tabGroups.add(container)
  container.addEventListener('keydown', (event) =>
    moveBetweenTabs(event, container, selector),
  )
}
