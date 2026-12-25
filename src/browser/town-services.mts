import { heroIconAtlas } from './engine/engine-pictures.mjs'
import { windowOrders } from './engine/game-orders.mjs'
import { townOrders } from './engine/town-orders.mjs'
import { closestTarget } from './closest-target.mjs'
import { plainGameText } from './game-text.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import type { GuildData } from './thieves-guild-markup.mjs'
import { createThievesGuildView } from './thieves-guild-view.mjs'
import {
  escapeUI,
  renderMarkup,
  useScreenComponents,
} from './ui/material-components.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'
import { warMachineStatsMarkup } from './war-machine-stats.mjs'
import type { MachineStats } from './war-machine-stats.mjs'

interface MachineUpgrade {
  readonly level?: number
  readonly qualified?: boolean
  readonly remaining: number
  readonly currentStats?: MachineStats | null
  readonly nextStats?: MachineStats | null
}

interface MachineFleet {
  readonly stock: number
  readonly owned: number
  readonly cost: number
  readonly canBuy?: boolean
}

interface NativePreview {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

interface Blacksmith {
  readonly unit?: { readonly name?: string }
  readonly cost?: number
  readonly canBuy?: boolean
  readonly alreadyOwned?: boolean
  readonly upgrade?: MachineUpgrade | null
  readonly fleet?: MachineFleet | null
  readonly preview?: NativePreview
}

interface ServiceState {
  readonly mode?: string
  readonly dialogKind?: string
  readonly blacksmith?: Blacksmith | null
  readonly thievesGuild?: GuildData | null
}

interface TownServicesOptions {
  readonly root: HTMLElement
  readonly command: (action: number) => void
}

const guildAtlases = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>()

const escapeText = (value: unknown) => escapeUI(plainGameText(value))

function blacksmithDetails(data: Blacksmith | null | undefined) {
  const machine = escapeText(data?.unit?.name || 'War machine')
  const upgrade = data?.upgrade
  const fleet = data?.fleet
  const french = getLanguage() === 'fr'
  if (fleet && !upgrade) {
    const outOfStock = french
      ? 'La forge est en rupture de stock.'
      : 'The blacksmith is out of stock.'
    const tooExpensive = french ? 'Or insuffisant.' : 'Not enough gold.'
    const status = fleet.stock <= 0 ? outOfStock : tooExpensive

    return {
      machine,
      description: '',
      action: french ? 'Acheter un exemplaire' : 'Buy one unit',
      status,
    }
  }

  if (!upgrade) {
    return {
      machine,
      description: 'Equip the visiting hero with a war machine.',
      action: `Buy ${escapeText(data?.unit?.name || 'war machine')}`,
      status: data?.alreadyOwned
        ? 'This hero already owns this war machine.'
        : 'A visiting hero, a free equipment slot and enough gold are required.',
    }
  }

  const level = Number(upgrade.level)
  let status = french ? 'Or insuffisant.' : 'Not enough gold.'
  if (!upgrade.qualified)
    status = french
      ? `Héros de niveau ${level} requis.`
      : `Requires a level ${level} hero.`

  if (upgrade.remaining <= 0)
    status = french
      ? 'La forge a atteint sa limite quotidienne.'
      : 'The blacksmith has reached its daily limit.'

  return {
    machine,
    description: french
      ? `Niveau actuel ${level - 1} · Améliorations disponibles aujourd’hui ${upgrade.remaining}`
      : `Current level ${level - 1} · Upgrades available today ${upgrade.remaining}`,
    action: french ? `Passer au niveau ${level}` : `Upgrade to level ${level}`,
    status,
  }
}

function fleetDetails(fleet: MachineFleet | null | undefined) {
  if (!fleet) return ''

  const french = getLanguage() === 'fr'

  return `<p>${french ? 'En stock' : 'In stock'} · ${fleet.stock}</p><p>${french ? 'Détenues par le héros' : 'Owned by the hero'} · ${fleet.owned}</p>`
}

function fleetAction(data: Blacksmith | null | undefined) {
  const fleet = data?.fleet
  if (!fleet || !data.upgrade) return ''

  const french = getLanguage() === 'fr'
  const cost = new Intl.NumberFormat(french ? 'fr-FR' : 'en-US').format(
    fleet.cost,
  )

  return `<button type="button" data-service-fleet-buy ${fleet.canBuy ? '' : 'disabled'}>${french ? 'Acheter un exemplaire' : 'Buy one unit'} · ${cost} ${french ? 'or' : 'gold'}</button>`
}

function blacksmithMarkup(data: Blacksmith | null | undefined) {
  const { machine, description, action, status } = blacksmithDetails(data)

  return `<header><h2>Blacksmith</h2><button type="button" data-service-back aria-label="Close">✕</button></header><div class="service-art"><canvas width="640" height="480" aria-label="${machine}"></canvas></div><section class="service-description"><h3>${machine}</h3>${description ? `<p>${escapeText(description)}</p>` : ''}${fleetDetails(data?.fleet)}${warMachineStatsMarkup(data?.upgrade?.currentStats, data?.upgrade?.nextStats)}<div class="service-cost"><img src="./web/h3-theme/resource-gold.png" alt="Gold"><strong>${new Intl.NumberFormat('en-US').format(data?.cost || 0)}</strong></div>${data?.canBuy ? '' : `<p role="status">${escapeText(status)}</p>`}</section><footer><button type="button" class="primary" data-service-buy ${data?.canBuy ? '' : 'disabled'}>${action}</button>${fleetAction(data)}</footer>`
}

const serviceKind = ({ mode, dialogKind }: ServiceState) =>
  mode === 'dialog' &&
  (dialogKind === 'blacksmith' || dialogKind === 'thieves-guild')
    ? dialogKind
    : ''

export function createTownServices({ root, command }: TownServicesOptions) {
  const playArea = root.querySelector('.mobile-play')
  const panel = document.createElement('section')
  panel.className = 'town-service'
  panel.setAttribute('aria-labelledby', 'town-service-title')

  let state: ServiceState = {}
  let key = ''
  let captureAt = 0
  const guildView = createThievesGuildView(panel)
  panel.addEventListener('click', (event) => {
    const button = closestTarget<HTMLButtonElement>(event, 'button')
    if (!button || button.disabled) return

    if (button.hasAttribute('data-service-buy')) windowOrders.confirm(command)
    else if (button.hasAttribute('data-service-fleet-buy'))
      townOrders.buyMachineFleet(command)
    else if (button.hasAttribute('data-service-back'))
      windowOrders[state.dialogKind === 'thieves-guild' ? 'confirm' : 'cancel'](
        command,
      )
  })

  function close() {
    if (!panel.isConnected) return

    required(useModalBoundary(panel), 'town service boundary').setOpen(false)
    guildView.deactivate()
    renderMarkup(panel, '')
    panel.remove()
    key = ''
  }

  return {
    update(next: ServiceState) {
      state = next
      const kind = serviceKind(next)
      root.toggleAttribute('data-town-service', Boolean(kind))
      if (!kind) {
        close()

        return
      }

      if (!panel.isConnected) required(playArea, 'game area').append(panel)

      const data = kind === 'blacksmith' ? next.blacksmith : next.thievesGuild
      const signature = JSON.stringify([kind, data, getLanguage()])
      if (signature === key) return

      key = signature
      panel.dataset.kind = kind
      if (kind === 'blacksmith') {
        guildView.deactivate()
        renderMarkup(panel, blacksmithMarkup(next.blacksmith))
        captureAt = performance.now() + 80
      } else {
        guildView.update(next.thievesGuild)
      }

      required(panel.querySelector('h2'), 'town service title').id =
        'town-service-title'
      useScreenComponents(panel)
    },
    paint(source: HTMLCanvasElement) {
      return paintServicePreview(panel, state, source, captureAt)
    },
  }
}

function paintGuildIcon(canvas: HTMLCanvasElement, atlas: HTMLCanvasElement) {
  if (guildAtlases.get(canvas) === atlas) return

  const index = Number(canvas.dataset.guildIcon)
  const context = required(canvas.getContext('2d'), 'guild icon canvas')
  context.clearRect(0, 0, 48, 48)
  context.drawImage(
    atlas,
    (index % 8) * 48,
    Math.floor(index / 8) * 48,
    48,
    48,
    0,
    0,
    48,
    48,
  )
  guildAtlases.set(canvas, atlas)
}

function paintServicePreview(
  panel: HTMLElement,
  state: ServiceState,
  source: HTMLCanvasElement,
  captureAt: number,
) {
  if (!panel.isConnected) return false

  const atlas = heroIconAtlas()
  if (state.dialogKind === 'thieves-guild' && atlas)
    for (const canvas of panel.querySelectorAll<HTMLCanvasElement>(
      '[data-guild-icon]',
    ))
      paintGuildIcon(canvas, atlas)

  if (state.dialogKind !== 'blacksmith' || performance.now() < captureAt)
    return true

  const preview = state.blacksmith?.preview
  if (!preview?.w || !preview.h) return true

  const canvas = required(panel.querySelector('canvas'), 'war machine canvas')
  required(canvas.getContext('2d'), 'war machine drawing').drawImage(
    source,
    (preview.x * source.width) / 800,
    (preview.y * source.height) / 600,
    (preview.w * source.width) / 800,
    (preview.h * source.height) / 600,
    0,
    0,
    canvas.width,
    canvas.height,
  )

  return true
}
