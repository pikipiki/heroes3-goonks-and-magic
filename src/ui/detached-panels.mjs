const detachedPanels = new Map()

export function isMaterialNodeAlive(node) {
  if (node.isConnected) return true
  for (let panel = node; panel; panel = panel.parentNode) {
    const owner = detachedPanels.get(panel)
    if (owner) return isMaterialNodeAlive(owner)
  }
  return false
}

export function forgetDetachedPanels() {
  for (const [panel, owner] of detachedPanels) {
    if (panel.isConnected || !isMaterialNodeAlive(owner)) {
      detachedPanels.delete(panel)
    }
  }
}

export function detachMaterialPanel(panel, owner) {
  detachedPanels.set(panel, owner)
  panel.remove()
}
