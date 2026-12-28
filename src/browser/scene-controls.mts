import { required } from './required-value.mjs'
import { createPanelMount } from './ui/material-components.mjs'

interface SceneState {
  readonly mode?: string
}

interface SceneLayout {
  readonly portrait: boolean
  readonly resources: boolean
}

interface SceneControlOptions {
  readonly root: HTMLElement
  readonly rootSize: { readonly width: number; readonly height: number }
}

const controlSelectors = {
  title: '.mobile-title',
  heroSwitch: '.hero-mobile-switch',
  zoomOut: '.scene-tools [data-ui=zoom-out]',
  zoomIn: '.scene-tools [data-ui=zoom-in]',
  center: '.map-center',
  castle: '.map-castle',
  tools: '.scene-tools',
  hint: '.scene-hint',
}

type SceneControl = keyof typeof controlSelectors

const controlNames: readonly SceneControl[] = [
  'title',
  'heroSwitch',
  'zoomOut',
  'zoomIn',
  'center',
  'castle',
  'tools',
  'hint',
]

const untitledModes = new Set<unknown>(['battle', 'map', 'fort'])

const isClassic = (
  state: SceneState,
  root: HTMLElement,
  mode: string,
  view: string,
) => state.mode === mode && root.dataset[view] === 'classic'

export function sceneControlVisibility(
  root: HTMLElement,
  state: SceneState,
  { portrait, resources }: SceneLayout,
): Record<SceneControl, boolean> {
  const { mode } = state
  const nativeLobby =
    mode === 'online-lobby' && root.dataset.mobileOnline === undefined
  const nativeMarket = isClassic(state, root, 'market', 'marketView')
  const nativeExchange =
    mode === 'hero-exchange' && root.dataset.exchangeView !== 'mobile'
  const plainDialog =
    mode === 'dialog' &&
    root.dataset.dialogPresentation === undefined &&
    root.dataset.mobileTavern === undefined

  return {
    title:
      !resources && !untitledModes.has(mode) && (portrait || mode !== 'town'),
    heroSwitch: isClassic(state, root, 'hero', 'heroView'),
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

export function createSceneControls({ root, rootSize }: SceneControlOptions) {
  const mounts = controlNames.map((name) => {
    const selector = controlSelectors[name]
    const panel = required(root.querySelector<HTMLElement>(selector), selector)
    const mount = createPanelMount(panel, root)

    return { name, mount }
  })
  let resources = false

  return {
    setResources(value: boolean) {
      resources = value
    },
    update(state: SceneState) {
      const portrait = rootSize.width <= rootSize.height
      const visible = sceneControlVisibility(root, state, {
        portrait,
        resources,
      })
      for (const { name, mount } of mounts) mount.toggle(visible[name])
    },
  }
}
