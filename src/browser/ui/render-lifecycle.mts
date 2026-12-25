import { restoreActionDock } from './action-dock.mjs'

import type { RenderCaches, RenderSnapshot } from './render-lifecycle.types.mjs'

var records: WeakMap<Element, readonly RenderSnapshot[]> | undefined
var origins: WeakMap<Element, RenderSnapshot> | undefined

function initializeCaches(): RenderCaches {
  records ??= new WeakMap<Element, readonly RenderSnapshot[]>()
  origins ??= new WeakMap<Element, RenderSnapshot>()

  return { records, origins }
}

export function restoreMovedActions(root: Element): void {
  const { origins: knownOrigins } = initializeCaches()
  for (const dock of [root, ...root.querySelectorAll('.ui-action-dock')]) {
    restoreActionDock(dock)
  }

  for (const node of root.querySelectorAll('[data-mui-component]')) {
    const origin = knownOrigins.get(node)
    if (origin?.parent?.isConnected === true && !root.contains(origin.parent)) {
      origin.parent.insertBefore(
        node,
        origin.next?.parentNode === origin.parent ? origin.next : null,
      )
    }
  }
}

export function prepareNativeRender(root: Element): void {
  const { records: savedRecords } = initializeCaches()
  restoreMovedActions(root)
  for (const record of savedRecords.get(root) ?? []) {
    const { node, parent, next } = record
    const remainsInsideRoot = root.contains(node) && node.parentNode !== parent
    const savedParentIsInsideRoot = parent !== null && root.contains(parent)

    if (remainsInsideRoot && savedParentIsInsideRoot) {
      parent.insertBefore(node, next?.parentNode === parent ? next : null)
    }
  }

  for (const node of root.querySelectorAll(
    '[data-ui-header-close=true]:not([data-mui-component]),.ui-action-dock:not([data-ui-source-dock])',
  )) {
    if (!node.children.length || node.hasAttribute('data-ui-header-close')) {
      node.remove()
    }
  }
}

export function recordNativeRender(root: Element): void {
  const { records: savedRecords, origins: knownOrigins } = initializeCaches()
  for (const dock of root.querySelectorAll('footer,.ui-action-dock')) {
    dock.setAttribute('data-ui-source-dock', 'true')
  }

  const nodes = [...root.querySelectorAll('[data-mui-component]')].map(
    (node) => ({ node, parent: node.parentNode, next: node.nextSibling }),
  )
  for (const record of nodes) {
    if (!knownOrigins.has(record.node)) {
      knownOrigins.set(record.node, record)
    }
  }

  savedRecords.set(root, nodes)
}
