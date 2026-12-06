import { useScreenComponents, renderMarkup } from './ui/material-components.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'
import { plainGameText } from './game-text.mjs'
import {
  creaturePortrait,
  paintCreaturePortraits,
} from './creature-portraits.mjs'
export function createBattleResult({ root, command }) {
  const panel = document.createElement('section')
  panel.className = 'battle-result'
  panel.setAttribute('aria-labelledby', 'battle-result-title')
  let data,
    key = '',
    captureAfter = 0,
    pending = false
  panel.addEventListener('click', (event) => {
    const button = event.target.closest('[data-result-confirm]')
    if (button && !pending) {
      pending = true
      button.disabled = true
      button.setAttribute('aria-busy', 'true')
      command(1)
    }
  })
  return {
    update(state) {
      data =
        state.mode === 'dialog' && state.dialogKind === 'battle-result'
          ? state.battleResult
          : null
      root.toggleAttribute('data-battle-result', Boolean(data))
      if (!data) {
        if (panel.isConnected) {
          useModalBoundary(panel).setOpen(false)
          renderMarkup(panel, '')
          panel.remove()
        }
        key = ''
        pending = false
        return
      }
      if (!panel.isConnected) root.append(panel)
      const signature = JSON.stringify(data)
      if (signature === key) return
      key = signature
      captureAfter = performance.now() + 80
      renderBattleResult(panel, data, pending)
      useScreenComponents(panel)
    },
    paint(source) {
      if (!panel.isConnected) return false
      if (performance.now() >= captureAfter)
        for (const canvas of panel.querySelectorAll('[data-result-side]')) {
          const region = data.sides[Number(canvas.dataset.resultSide)].portrait
          if (region?.length === 4)
            canvas
              .getContext('2d')
              .drawImage(
                source,
                (region[0] * source.width) / 800,
                (region[1] * source.height) / 600,
                (region[2] * source.width) / 800,
                (region[3] * source.height) / 600,
                0,
                0,
                58,
                64,
              )
        }
      paintCreaturePortraits(panel)
      return true
    },
  }
}

function renderBattleResult(panel, data, pending) {
  const text = (tag, value) => {
    const element = document.createElement(tag)
    element.textContent = plainGameText(value)
    return element
  }
  panel.replaceChildren()
  const title = text('h2', data.won ? 'Victory' : 'Defeat')
  title.id = 'battle-result-title'
  const header = document.createElement('header')
  header.append(title)
  const copy = text('p', data.description)
  copy.className = 'result-description'
  const sides = document.createElement('div')
  sides.className = 'result-sides'
  for (const [index, side] of (data.sides || []).entries()) {
    const section = document.createElement('section'),
      portrait = document.createElement('canvas')
    portrait.width = 58
    portrait.height = 64
    portrait.dataset.resultSide = index
    const heading = document.createElement('header')
    heading.append(
      portrait,
      text('h3', side.name),
      text('strong', side.winner ? 'Victorious' : 'Defeated'),
    )
    section.append(
      heading,
      text('h4', index === 0 ? 'Attacker losses' : 'Defender losses'),
    )
    const list = document.createElement('div')
    list.className = 'result-losses'
    for (const loss of side.losses || []) {
      const row = document.createElement('article')
      renderMarkup(row, creaturePortrait(loss, { alt: false }))
      row.append(text('span', loss.name), text('strong', '−' + loss.count))
      list.append(row)
    }
    if (!side.losses?.length) list.append(text('p', 'No casualties'))
    section.append(list)
    sides.append(section)
  }
  const button = text('button', '✓ Confirm')
  button.className = 'primary'
  button.dataset.resultConfirm = ''
  const content = document.createElement('div')
  content.className = 'result-content'
  content.append(copy, sides)
  button.disabled = pending
  panel.append(header, content, button)
  renderMarkup(panel, panel.innerHTML)
}
