import { createThievesGuildView } from './thieves-guild-view.mjs'
import { useScreenComponents, renderMarkup } from './ui/material-components.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'
import { getLanguage } from './locale-state.mjs'
import { plainGameText } from './game-text.mjs'
const esc = (value) =>
  plainGameText(value).replace(
    /[&<>"']/g,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        character
      ],
  )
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
        renderMarkup(
          panel,
          `${head('Blacksmith')}<div class="service-art"><canvas width="640" height="480" aria-label="${esc(data?.unit?.name || 'War machine')}"></canvas></div><section class="service-description"><h3>${esc(data?.unit?.name || 'War machine')}</h3><p>Equip the visiting hero with a war machine.</p><div class="service-cost"><img src="./web/h3-theme/resource-gold.png" alt="Gold"><strong>${new Intl.NumberFormat('en-US').format(data?.cost || 0)}</strong></div>${data?.canBuy ? '' : `<p role="status">${data?.alreadyOwned ? 'This hero already owns this war machine.' : 'A visiting hero, a free equipment slot and enough gold are required.'}</p>`}</section><footer><button type="button" class="primary" data-service-buy ${data?.canBuy ? '' : 'disabled'}>Buy ${esc(data?.unit?.name || 'war machine')}</button><button type="button" data-service-back>← Back</button></footer>`,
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
