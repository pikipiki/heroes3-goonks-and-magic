import { renderMaterialNodes } from './mui-runtime.mjs'
import { restoreActionDock } from './action-dock.mjs'
import type {
  MaterialRenderOptions,
  PreparedNodeRecord,
  RenderCaches,
} from './render.types.mjs'

const ACTION_DOCK = '.ui-action-dock'
const MATERIAL_NODE = '[data-mui-component]'
const ADAPTER_NODES =
  '[data-ui-header-close=true]:not([data-mui-component]),.ui-action-dock:not([data-ui-source-dock])'
const DOCKS_TO_MARK = 'footer,.ui-action-dock'

var records: WeakMap<Element, readonly PreparedNodeRecord[]> | undefined
var origins: WeakMap<Element, PreparedNodeRecord> | undefined

function initializeCaches(): RenderCaches {
  records ??= new WeakMap<Element, readonly PreparedNodeRecord[]>()
  origins ??= new WeakMap<Element, PreparedNodeRecord>()

  return { records, origins }
}

function originNextNode(origin: PreparedNodeRecord, parent: Node): Node | null {
  return origin.next?.parentNode === parent ? origin.next : null
}

function recordForNode(node: Element): PreparedNodeRecord {
  const parent = node.parentNode
  const next = node.nextSibling

  return { node, parent, next }
}

export function restoreMovedActions(root: Element): void {
  const { origins: knownOrigins } = initializeCaches()
  const docks = [root, ...root.querySelectorAll(ACTION_DOCK)]

  for (const dock of docks) {
    restoreActionDock(dock)
  }

  for (const node of root.querySelectorAll(MATERIAL_NODE)) {
    const origin = knownOrigins.get(node)
    if (origin?.parent?.isConnected && !root.contains(origin.parent)) {
      origin.parent.insertBefore(node, originNextNode(origin, origin.parent))
    }
  }
}

function refreshMaterialRoot(root: Element, draw: () => void): void {
  const { records: savedRecords, origins: knownOrigins } = initializeCaches()
  restoreMovedActions(root)

  for (const record of savedRecords.get(root) ?? []) {
    const { node, parent } = record
    const moved = root.contains(node) && node.parentNode !== parent
    const parentStillInRoot = parent !== null && root.contains(parent)

    if (moved && parentStillInRoot) {
      parent.insertBefore(node, originNextNode(record, parent))
    }
  }

  for (const node of root.querySelectorAll(ADAPTER_NODES)) {
    if (!node.children.length || node.hasAttribute('data-ui-header-close')) {
      node.remove()
    }
  }

  draw()

  for (const dock of root.querySelectorAll(DOCKS_TO_MARK)) {
    dock.setAttribute('data-ui-source-dock', 'true')
  }

  const nodes = Array.from(root.querySelectorAll(MATERIAL_NODE), recordForNode)

  for (const record of nodes) {
    if (!knownOrigins.has(record.node)) {
      knownOrigins.set(record.node, record)
    }
  }

  savedRecords.set(root, nodes)
}

export function createButtonSource(disabled: boolean): HTMLButtonElement {
  const button = document.createElement('button')
  button.disabled = disabled

  return button
}

export function createTonalButtonSource(
  label: string,
  disabled: boolean,
): HTMLButtonElement {
  const button = createButtonSource(disabled)
  button.type = 'button'
  button.className = 'ui-button'
  button.dataset.uiVariant = 'tonal'
  const caption = document.createElement('span')
  caption.className = 'ui-button-label'
  caption.textContent = label
  button.append(caption)

  return button
}

export function renderPreparedNodes(
  root: Element,
  nodes: readonly Node[],
  options?: MaterialRenderOptions,
): void {
  refreshMaterialRoot(root, () => renderMaterialNodes(root, nodes, options))
}

export function renderExistingChildren(
  root: Element,
  options?: MaterialRenderOptions,
): void {
  function draw(): void {
    const children = Array.from(root.childNodes, (node) => node.cloneNode(true))

    renderMaterialNodes(root, children, options)
  }

  refreshMaterialRoot(root, draw)
}

export function clearRenderedNodes(
  root: Element,
  options?: MaterialRenderOptions,
): void {
  refreshMaterialRoot(root, () => renderMaterialNodes(root, [], options))
}
