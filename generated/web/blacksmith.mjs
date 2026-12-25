import { readBlacksmith } from './engine/state-check.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { drawNativeArea } from './native-area.mjs'
import { required } from './required-value.mjs'
import { useScreenComponents } from './ui/material-components.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'
import { disposeMaterialRoot, showBlacksmith } from './ui/mui-runtime.mjs'
const BLACKSMITH_KIND = 'blacksmith'
const DIALOG_MODE = 'dialog'
const TITLE_ID = 'town-service-title'
const NATIVE_REDRAW_DELAY = 80
const NOTHING_FORGED = {}
function createPanel() {
  const panel = document.createElement('section')
  panel.className = 'town-service'
  panel.dataset['kind'] = BLACKSMITH_KIND
  panel.setAttribute('aria-labelledby', TITLE_ID)
  return panel
}
export function createBlacksmith({ root, command }) {
  const panel = createPanel()
  const state = createStateStore(NOTHING_FORGED)
  let signature = ''
  let captureAt = 0
  function open() {
    required(root.querySelector('.mobile-play'), 'game area').append(panel)
    showBlacksmith(panel, { state, send: command })
    useScreenComponents(panel)
  }
  function close() {
    if (!panel.isConnected) {
      return
    }
    required(useModalBoundary(panel), 'blacksmith boundary').setOpen(false)
    disposeMaterialRoot(panel, false)
    panel.remove()
    signature = ''
  }
  function receive(received) {
    const next = JSON.stringify(received ?? NOTHING_FORGED)
    if (next === signature) {
      return
    }
    signature = next
    captureAt = performance.now() + NATIVE_REDRAW_DELAY
    state.publish(readBlacksmith(received ?? NOTHING_FORGED) ?? state.read())
  }
  function update({ mode, dialogKind, blacksmith }) {
    if (mode !== DIALOG_MODE || dialogKind !== BLACKSMITH_KIND) {
      close()
      return
    }
    receive(blacksmith)
    if (!panel.isConnected) {
      open()
    }
  }
  function paint(source) {
    const { preview } = state.read()
    const canvas = panel.querySelector('canvas')
    if (canvas && preview && performance.now() >= captureAt) {
      drawNativeArea(canvas, source, preview)
    }
    return panel.isConnected
  }
  return { update, paint }
}
