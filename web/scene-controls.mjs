import { createPanelMount } from './ui/material-components.mjs'

const classic = (state, root, mode, view) =>
  state.mode === mode && root.dataset[view] === 'classic'

export function sceneControlVisibility(root, state, { portrait, resources }) {
  const { mode } = state
  const nativeLobby =
    mode === 'online-lobby' && root.dataset.mobileOnline === undefined
  const nativeMarket = classic(state, root, 'market', 'marketView')
  const nativeExchange =
    mode === 'hero-exchange' && root.dataset.exchangeView !== 'mobile'
  const plainDialog =
    mode === 'dialog' &&
    root.dataset.dialogPresentation === undefined &&
    root.dataset.mobileTavern === undefined
  return {
    title:
      !resources &&
      !['battle', 'map', 'fort'].includes(mode) &&
      (portrait || mode !== 'town'),
    heroSwitch: classic(state, root, 'hero', 'heroView'),
    zoomOut: mode !== 'map',
    zoomIn: mode !== 'map',
    center: mode === 'map',
    castle: mode === 'map',
    tools: mode === 'map' || nativeLobby || nativeMarket || nativeExchange,
    hint:
      nativeLobby ||
      nativeMarket ||
      (portrait && (mode === 'map' || plainDialog)),
  }
}

export function createSceneControls({ root, rootSize }) {
  const mountPanel = (selector) =>
    createPanelMount(root.querySelector(selector), root)
  const mounts = {
    title: mountPanel('.mobile-title'),
    heroSwitch: mountPanel('.hero-mobile-switch'),
    zoomOut: mountPanel('.scene-tools [data-ui=zoom-out]'),
    zoomIn: mountPanel('.scene-tools [data-ui=zoom-in]'),
    center: mountPanel('.map-center'),
    castle: mountPanel('.map-castle'),
    tools: mountPanel('.scene-tools'),
    hint: mountPanel('.scene-hint'),
  }
  let resources = false
  return {
    setResources(value) {
      resources = value
    },
    update(state) {
      const portrait = rootSize.width <= rootSize.height
      const visible = sceneControlVisibility(root, state, {
        portrait,
        resources,
      })
      for (const [name, mount] of Object.entries(mounts))
        mount.toggle(visible[name])
    },
  }
}
