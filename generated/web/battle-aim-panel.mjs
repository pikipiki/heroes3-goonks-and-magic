import { disposeMaterialRoot, showBattleAim } from './ui/mui-runtime.mjs'
const SCREEN = '#mobile-app'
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
    const screen = scene.closest(SCREEN)
    const host = isWide ? screen?.querySelector(COMMANDS) : screen
    if (!host || panel?.parentElement === host) {
      return
    }
    close()
    panel = document.createElement('section')
    panel.className = 'battle-aim'
    panel.classList.toggle('battle-aim--tall', !isWide)
    host.append(panel)
    showBattleAim(panel, services)
  }
  return { follow, close }
}
