export const tabSelector =
  '[data-hero-tab],[data-school],[data-building-tab],[data-guild-level]'

const tabKeys = ['ArrowLeft', 'ArrowRight', 'Home', 'End']
const tabGroups = new WeakSet<Element>()

function nextIndex(key: string, current: number, count: number): number {
  if (key === 'Home') return 0

  if (key === 'End') return count - 1

  return (current + (key === 'ArrowLeft' ? -1 : 1) + count) % count
}

function moveBetweenTabs(
  event: KeyboardEvent,
  container: Element,
  selector: string,
) {
  const tabs = [...container.querySelectorAll<HTMLButtonElement>(selector)]

  const isTarget = (button: Element) => button === event.target

  if (!tabKeys.includes(event.key) || !tabs.some(isTarget)) return

  const items = tabs.filter((button) => !button.disabled)
  const next =
    items[nextIndex(event.key, items.findIndex(isTarget), items.length)]
  event.preventDefault()
  event.stopPropagation()
  next?.focus({ preventScroll: true })
  next?.click()
}

function describeTab(button: HTMLElement, mixed: boolean) {
  button.classList.add('ui-tab')
  button.setAttribute('role', mixed ? 'button' : 'tab')
  const selected = button.getAttribute('aria-pressed') === 'true'
  if (mixed) button.removeAttribute('aria-selected')
  else button.setAttribute('aria-selected', String(selected))

  button.tabIndex = selected ? 0 : -1
}

export function useTabs(container: HTMLElement, selector = tabSelector): void {
  if (container.closest('.MuiTabs-root')) return

  const buttons = [...container.querySelectorAll<HTMLElement>(selector)]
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
