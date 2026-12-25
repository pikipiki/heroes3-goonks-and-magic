import { readTavern } from './engine/state-check.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { canCloseTavern } from './native-dialog.mjs'
import { required } from './required-value.mjs'
import { paintPortrait } from './tavern-portraits.mjs'
import { useScreenComponents } from './ui/material-components.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'
import { disposeMaterialRoot, showTavern } from './ui/mui-runtime.mjs'
const TITLE_ID = 'mobile-tavern-title'
const PORTRAIT_SELECTOR = '[data-tavern-portrait]'
const SINGLE_CLICK = 1
const EMPTY_TAVERN = {}
function createPanel() {
  const panel = document.createElement('section')
  panel.className = 'mobile-tavern'
  panel.setAttribute('aria-labelledby', TITLE_ID)
  return panel
}
export function createMobileTavern({ root, command, pointer }) {
  const panel = createPanel()
  const state = createStateStore(EMPTY_TAVERN)
  let signature = ''
  function pressScene({ x: left, y: top, w: width, h: height }) {
    pointer(
      { x: Math.floor(left + width / 2), y: Math.floor(top + height / 2) },
      SINGLE_CLICK,
    )
  }
  function open() {
    required(root.querySelector('.mobile-play'), 'tavern screen').append(panel)
    showTavern(panel, { state, send: command, pressScene })
    useScreenComponents(panel)
  }
  function close() {
    if (!panel.isConnected) {
      return
    }
    required(useModalBoundary(panel), 'tavern dialog').setOpen(false)
    disposeMaterialRoot(panel, false)
    panel.remove()
  }
  function receive(frame) {
    const { turn, tavern, tavernHeroes } = frame
    const next = JSON.stringify([turn, tavern, tavernHeroes])
    if (next === signature) {
      return
    }
    signature = next
    state.publish(readTavern(frame) ?? state.read())
  }
  function update(frame) {
    const active = canCloseTavern(frame)
    root.toggleAttribute('data-mobile-tavern', active)
    if (!active) {
      close()
      return
    }
    receive(frame)
    if (!panel.isConnected) {
      open()
    }
  }
  function paint(source) {
    const { tavernHeroes = {} } = state.read()
    for (const canvas of panel.querySelectorAll(PORTRAIT_SELECTOR)) {
      const hero = tavernHeroes[String(canvas.dataset['tavernPortrait'])]
      if (hero) {
        paintPortrait(canvas, hero, source)
      }
    }
    return panel.isConnected
  }
  return { update, paint }
}
