import { disposeMaterialRoot, showBattleAim } from './ui/mui-runtime.mjs'
const COMMANDS = '.battle-panel'
export function createAimPanel(services) {
  let panel
  function close() {
    if (panel) {
      disposeMaterialRoot(panel, false)
      panel.remove()
      panel = undefined
    }
  }
  function follow(scene, isWide) {
    if (!services.source.read()) {
      close()
      return
    }
    const commands = scene.closest('#mobile-app')?.querySelector(COMMANDS)
    const host = isWide ? commands : scene.parentElement
    if (!host || panel?.parentElement === host) {
      return
    }
    close()
    panel = document.createElement('section')
    panel.className = 'battle-aim'
    host.append(panel)
    showBattleAim(panel, services)
  }
  return { follow, close }
}
