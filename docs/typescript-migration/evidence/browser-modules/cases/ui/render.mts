import '../../dom-environment.mjs'

type Rendering = {
  renderMarkup: (
    target: Element,
    markup: string,
    options?: { readonly stable?: boolean },
  ) => void
  restoreMovedActions: (target: Element) => void
}

const ACTIONS =
  '<div class="slot"><button id="first">First</button><button id="second">Second</button></div><footer></footer>'

function child(root: Element, selector: string): Element {
  const match = root.querySelector(selector)

  if (!match) {
    throw new Error(`The fixture did not render ${selector}`)
  }

  return match
}

function panel(): HTMLElement {
  const element = document.createElement('section')
  document.body.append(element)

  return element
}

function recoverMovedActions(renderer: Rendering): readonly unknown[] {
  const root = panel()
  const outside = panel()
  renderer.renderMarkup(root, ACTIONS)

  const slot = child(root, '.slot')
  const first = child(root, '#first')
  const second = child(root, '#second')

  outside.append(first)
  renderer.restoreMovedActions(outside)

  const sameNodes = slot.children[0] === first && slot.children[1] === second
  const footerIsOwned = child(root, 'footer').getAttribute(
    'data-ui-source-dock',
  )

  slot.append(first)
  renderer.renderMarkup(root, ACTIONS, { stable: true })

  const order = Array.from(slot.children, (button) => button.id)
  const reusedNodes = slot.children[0] === first && slot.children[1] === second

  root.remove()
  outside.remove()

  return [sameNodes, footerIsOwned, order, reusedNodes]
}

function cleanOrphanActions(renderer: Rendering): readonly unknown[] {
  const root = panel()
  renderer.renderMarkup(root, ACTIONS)

  const orphanDock = document.createElement('div')
  const orphanClose = document.createElement('span')
  const occupiedDock = document.createElement('div')
  const sourceDock = child(root, 'footer')
  orphanDock.className = 'ui-action-dock'
  orphanClose.setAttribute('data-ui-header-close', 'true')
  occupiedDock.className = 'ui-action-dock'
  occupiedDock.append(document.createElement('span'))
  root.append(orphanDock, orphanClose, occupiedDock)

  const observed: string[] = []
  const monitor = new MutationObserver(() => {})
  monitor.observe(root, { subtree: true, childList: true })

  renderer.renderMarkup(root, ACTIONS, { stable: true })

  for (const change of monitor.takeRecords()) {
    for (const removed of change.removedNodes) {
      if (removed === orphanDock) observed.push('orphan dock')
      if (removed === orphanClose) observed.push('orphan close')
      if (removed === occupiedDock) observed.push('occupied dock')
      if (removed === sourceDock) observed.push('source dock')
    }
  }

  monitor.disconnect()
  root.remove()

  return observed
}

export default function renderCases(): Iterable<
  readonly [string, (renderer: Rendering) => readonly unknown[]]
> {
  return [
    [
      'moved controls preserve parent, sibling order and identity',
      recoverMovedActions,
    ],
    ['orphan cleanup preserves the native dock contract', cleanOrphanActions],
  ]
}
