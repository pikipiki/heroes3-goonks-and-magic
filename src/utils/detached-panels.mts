const DETACHED_PANELS = new Map<Node, Node>()

export function isMaterialNodeAlive(node: Node): boolean {
  if (node.isConnected) {
    return true
  }

  for (let panel: Node | null = node; panel; panel = panel.parentNode) {
    const owner = DETACHED_PANELS.get(panel)
    if (owner) {
      return isMaterialNodeAlive(owner)
    }
  }

  return false
}

export function forgetDetachedPanels(): void {
  for (const [panel, owner] of DETACHED_PANELS) {
    if (panel.isConnected || !isMaterialNodeAlive(owner)) {
      DETACHED_PANELS.delete(panel)
    }
  }
}

export function detachMaterialPanel(panel: ChildNode, owner: Node): void {
  DETACHED_PANELS.set(panel, owner)
  panel.remove()
}
