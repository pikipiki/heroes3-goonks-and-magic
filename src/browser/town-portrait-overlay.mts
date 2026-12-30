import { townOrders } from './engine/town-orders.mjs'
import { required } from './required-value.mjs'
import type { Rect } from './town-building-layout.mjs'
import type { TownState } from './town-portrait-layout.mjs'
import { createUIElement } from './ui/material-components.mjs'

export interface TownBuildingTarget {
  readonly id: number
  readonly key: string
  readonly name?: string
  readonly site: string
  readonly label: string
  readonly labelLines?: readonly string[]
  readonly labelHeight?: number
  readonly labelWidth?: number
  readonly labelLeft?: number
  readonly labelTop?: number
  readonly hit: Rect
}

interface OverlayOptions {
  readonly root: HTMLElement
  readonly command: (action: number, value: number) => void
  readonly getState: () => TownState
}

interface BuildingButton {
  readonly button: HTMLButtonElement
  readonly listeners: AbortController
}

const eighthDwelling = 7
const isEighthDwelling = /^dwelling(?:Up)?Lvl8$/

function placeButton(
  button: HTMLButtonElement,
  building: TownBuildingTarget,
  faction: string,
) {
  const { label: name, hit } = building
  button.setAttribute('aria-label', name)
  button.toggleAttribute(
    'data-town-grail',
    faction === 'goonk' && building.site === 'grail',
  )
  button.title = name
  const label = required(button.querySelector('span'), 'town building name')
  const { labelWidth = hit.w, labelLeft = 0, labelTop } = building
  const caption = (building.labelLines || [name]).join('\n')
  if (label.textContent !== caption) label.textContent = caption

  label.style.width = `${labelWidth}px`
  label.style.height = `${building.labelHeight || 14}px`
  label.style.left = `${labelLeft}px`
  label.style.top = labelTop === undefined ? '' : `${labelTop}px`
  Object.assign(button.style, {
    left: `${hit.x}px`,
    top: `${hit.y}px`,
    width: `${hit.w}px`,
    height: `${hit.h}px`,
  })
}

interface Hover {
  building: number | null
}

function selectBuilding(
  building: TownBuildingTarget,
  hover: Hover,
  { command, getState }: OverlayOptions,
) {
  const { mode, buildings } = getState()
  if (
    mode !== 'town' ||
    !buildings?.some((record) => record.id === building.id && record.built)
  )
    return

  hover.building = building.id
  if (isEighthDwelling.test(building.key))
    townOrders.openDwelling(command, eighthDwelling)
  else townOrders.openBuilding(command, building.id)
}

function createButton(
  building: TownBuildingTarget,
  hover: Hover,
  options: OverlayOptions,
): BuildingButton {
  const listeners = new AbortController()
  const { signal } = listeners
  const button = createUIElement('button')
  button.className = 'town-building-hit'
  button.translate = false
  button.dataset.townBuilding = String(building.id)
  const label = document.createElement('span')
  label.className = 'town-building-name'
  label.translate = false
  button.append(label)

  const enter = () => {
    hover.building = building.id
  }

  const leave = () => {
    hover.building = null
  }

  button.addEventListener('pointerenter', enter, { signal })
  button.addEventListener('pointerleave', leave, { signal })
  button.addEventListener('focus', enter, { signal })
  button.addEventListener('blur', leave, { signal })
  button.addEventListener(
    'click',
    (event) => {
      event.stopPropagation()
      selectBuilding(building, hover, options)
    },
    { signal },
  )

  return { button, listeners }
}

function removeMissing(
  buttons: Map<number, BuildingButton>,
  buildings: readonly TownBuildingTarget[],
  hover: Hover,
) {
  const active = new Set(buildings.map((building) => building.id))
  for (const [buildingId, { button, listeners }] of buttons) {
    if (active.has(buildingId)) continue

    listeners.abort()
    button.remove()
    buttons.delete(buildingId)
    if (hover.building === buildingId) hover.building = null
  }
}

function attachOverlay(root: HTMLElement) {
  const overlay = document.createElement('section')
  overlay.className = 'town-portrait-buildings'
  overlay.setAttribute('aria-label', 'Bâtiments de la ville')
  required(root.querySelector('.mobile-play'), 'game area').append(overlay)

  return overlay
}

export function createTownOverlay(options: OverlayOptions) {
  const { root } = options
  const buttons = new Map<number, BuildingButton>()
  const hover: Hover = { building: null }
  let overlay: HTMLElement | undefined
  let signature = ''

  function clear() {
    for (const { listeners } of buttons.values()) listeners.abort()

    buttons.clear()
    overlay?.replaceChildren()
    hover.building = null
    signature = ''
  }

  return {
    clear,
    get hovered() {
      return hover.building
    },
    release() {
      if (!overlay) return

      clear()
      overlay.remove()
      overlay = undefined
    },
    show(faction: string, width: number, height: number) {
      overlay ??= attachOverlay(root)
      root.dataset.townLayout = 'portrait'
      overlay.dataset.faction = faction
      overlay.style.width = `${width}px`
      overlay.style.height = `${height}px`
    },
    sync(
      key: string,
      buildings: readonly TownBuildingTarget[],
      faction: string,
    ) {
      if (signature === key) return

      signature = key
      removeMissing(buttons, buildings, hover)
      for (const building of buildings) {
        const known = buttons.get(building.id)
        const record = known ?? createButton(building, hover, options)
        if (!known) {
          buttons.set(building.id, record)
          overlay?.append(record.button)
        }

        placeButton(record.button, building, faction)
      }
    },
  }
}
