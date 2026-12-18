import { createThievesGuildView } from './thieves-guild-view.mjs'
import { useScreenComponents, renderMarkup } from './ui/material-components.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'
import { getLanguage } from './locale-state.mjs'
import { plainGameText } from './game-text.mjs'
import { warMachineStatsMarkup } from './war-machine-stats.mjs'
const esc = (value) =>
  plainGameText(value).replace(
    /[&<>"']/g,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        character
      ],
  )

function blacksmithDetails(data) {
  const machine = esc(data?.unit?.name || 'War machine')
  const upgrade = data?.upgrade
  const fleet = data?.fleet
  const french = getLanguage() === 'fr'
  if (fleet && !upgrade) {
    const status =
      fleet.stock <= 0
        ? french
          ? 'La forge est en rupture de stock.'
          : 'The blacksmith is out of stock.'
        : french
          ? 'Or insuffisant.'
          : 'Not enough gold.'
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
      action: `Buy ${esc(data?.unit?.name || 'war machine')}`,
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
function fleetDetails(fleet) {
  if (!fleet) return ''
  const french = getLanguage() === 'fr'
  return `<p>${french ? 'En stock' : 'In stock'} · ${fleet.stock}</p><p>${french ? 'Détenues par le héros' : 'Owned by the hero'} · ${fleet.owned}</p>`
}

function fleetAction(data) {
  const fleet = data?.fleet
  if (!fleet || !data.upgrade) return ''
  const french = getLanguage() === 'fr'
  const cost = new Intl.NumberFormat(french ? 'fr-FR' : 'en-US').format(
    fleet.cost,
  )
  return `<button type="button" data-service-fleet-buy ${fleet.canBuy ? '' : 'disabled'}>${french ? 'Acheter un exemplaire' : 'Buy one unit'} · ${cost} ${french ? 'or' : 'gold'}</button>`
}
// Native callbacks and visibility rules remain authoritative for purchases and intelligence.
export function createTownServices({ root, command }) {
  const playArea = root.querySelector('.mobile-play')
  const panel = document.createElement('section')
  panel.className = 'town-service'
  panel.setAttribute('aria-labelledby', 'town-service-title')

  let state,
    key = '',
    captureAt = 0
  const guildView = createThievesGuildView(panel)
  panel.addEventListener('click', (event) => {
    const button = event.target.closest('button')
    if (!button || button.disabled) return
    if (button.hasAttribute('data-service-buy')) command(1)
    else if (button.hasAttribute('data-service-fleet-buy')) command(118)
    else if (button.hasAttribute('data-service-back'))
      command(state.dialogKind === 'thieves-guild' ? 1 : 0)
  })
  return {
    update(next) {
      state = next
      const kind =
        next.mode === 'dialog' &&
        ['blacksmith', 'thieves-guild'].includes(next.dialogKind)
          ? next.dialogKind
          : ''
      root.toggleAttribute('data-town-service', Boolean(kind))
      if (!kind) {
        if (panel.isConnected) {
          useModalBoundary(panel).setOpen(false)
          guildView.deactivate()
          renderMarkup(panel, '')
          panel.remove()
          key = ''
        }
        return
      }
      if (!panel.isConnected) playArea.append(panel)
      const data = kind === 'blacksmith' ? next.blacksmith : next.thievesGuild,
        signature = JSON.stringify([kind, data, getLanguage()])
      if (signature === key) return
      key = signature
      panel.dataset.kind = kind
      const head = (title) =>
        `<header><h2>${esc(title)}</h2><button type="button" data-service-back aria-label="Close">✕</button></header>`
      if (kind === 'blacksmith') {
        guildView.deactivate()
        const { machine, description, action, status } = blacksmithDetails(data)
        renderMarkup(
          panel,
          `${head('Blacksmith')}<div class="service-art"><canvas width="640" height="480" aria-label="${machine}"></canvas></div><section class="service-description"><h3>${machine}</h3>${description ? `<p>${esc(description)}</p>` : ''}${fleetDetails(data?.fleet)}${warMachineStatsMarkup(data?.upgrade?.currentStats, data?.upgrade?.nextStats)}<div class="service-cost"><img src="./web/h3-theme/resource-gold.png" alt="Gold"><strong>${new Intl.NumberFormat('en-US').format(data?.cost || 0)}</strong></div>${data?.canBuy ? '' : `<p role="status">${esc(status)}</p>`}</section><footer><button type="button" class="primary" data-service-buy ${data?.canBuy ? '' : 'disabled'}>${action}</button>${fleetAction(data)}<button type="button" data-service-back>← Back</button></footer>`,
        )
        captureAt = performance.now() + 80
      } else {
        guildView.update(data)
      }
      panel.querySelector('h2').id = 'town-service-title'
      useScreenComponents(panel)
    },
    paint(source) {
      return paintServicePreview(panel, state, source, captureAt)
    },
  }
}

function paintServicePreview(panel, state, source, captureAt) {
  if (!panel.isConnected) return false
  const atlas = window.goonkHeroIconAtlas
  if (state.dialogKind === 'thieves-guild' && atlas)
    for (const canvas of panel.querySelectorAll('[data-guild-icon]')) {
      if (canvas._guildAtlas === atlas) continue
      const index = Number(canvas.dataset.guildIcon),
        context = canvas.getContext('2d')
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
      canvas._guildAtlas = atlas
    }
  if (state.dialogKind === 'blacksmith' && performance.now() >= captureAt) {
    const canvas = panel.querySelector('canvas'),
      preview = state.blacksmith?.preview
    if (preview?.w && preview.h) {
      const context = canvas.getContext('2d')
      context.drawImage(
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
    }
  }
  return true
}
