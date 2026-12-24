import { spellbookOrders } from './engine/battle-orders.mjs'
import { windowOrders } from './engine/game-orders.mjs'
import { closestTarget } from './closest-target.mjs'
import { required } from './required-value.mjs'
import { warmSpellIcons } from './spell-icons.mjs'
import { createSpellScroll } from './spell-scroll.mjs'
import {
  advanceReuse,
  choose,
  findSpell,
  heroOf,
  leaveCategory,
  render,
  reuseSpell,
  selectSpell,
  settlePending,
} from './spellbook-model.mjs'
import { renderMarkup, useScreenComponents } from './ui/material-components.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'
const isFiniteNumber = (value) => Number.isFinite(value)
function replaceBrokenIcon(image, spell) {
  const original = document.querySelector('#canvas')
  if (!original || !isFiniteNumber(spell?.x) || !isFiniteNumber(spell.y)) {
    image.remove()
    return
  }
  const canvas = document.createElement('canvas')
  canvas.width = 65
  canvas.height = 64
  canvas.setAttribute('aria-hidden', 'true')
  required(canvas.getContext('2d'), 'spell icon canvas').drawImage(
    original,
    spell.x,
    spell.y,
    65,
    64,
    0,
    0,
    65,
    64,
  )
  image.replaceWith(canvas)
}
function navigate(model, { spellContext, school, page, closeBook }) {
  const { command } = model
  model.reusing = null
  if (spellContext !== undefined) {
    model.selected = null
    spellbookOrders.chooseContext(command, Number(spellContext))
    return
  }
  if (school !== undefined || page !== undefined) leaveCategory(model)
  if (school !== undefined)
    spellbookOrders.chooseSchool(command, Number(school))
  if (page !== undefined) spellbookOrders.turnPage(command, Number(page))
  if (closeBook !== undefined) {
    model.pending = null
    windowOrders.cancel(command)
  }
}
function press(model, event) {
  const button = closestTarget(event, 'button')
  if (!button || button.disabled) return
  const { dataset } = button
  if (dataset.spell !== undefined) selectSpell(model, Number(dataset.spell))
  else if (dataset.castSpell !== undefined) {
    const spell = findSpell(model, model.selected)
    if (spell?.enabled) choose(model, spell)
  } else if (dataset.reuse !== undefined) reuseSpell(model)
  else navigate(model, dataset)
}
function connect(model) {
  const { panel, command } = model
  panel.addEventListener(
    'error',
    ({ target }) => {
      if (target instanceof HTMLImageElement && target.matches('.spell-icon'))
        replaceBrokenIcon(target, findSpell(model, Number(target.dataset.icon)))
    },
    true,
  )
  panel.addEventListener('click', (event) => press(model, event))
  panel.addEventListener('change', ({ target }) => {
    if (
      !(target instanceof HTMLSelectElement) ||
      !target.matches('[data-school-select]')
    )
      return
    leaveCategory(model)
    spellbookOrders.chooseSchool(command, Number(target.value))
  })
}
function close(model) {
  const { panel, scrollBook } = model
  if (panel.isConnected) {
    required(useModalBoundary(panel), 'spellbook boundary').setOpen(false)
    renderMarkup(panel, '')
    panel.remove()
  }
  model.signature = ''
  model.reusing = null
  model.selected = null
  scrollBook.reset()
}
export function createMobileSpellbook({ root, command }) {
  warmSpellIcons()
  const playArea = root.querySelector('.mobile-play')
  const panel = document.createElement('section')
  panel.className = 'mobile-spellbook'
  panel.setAttribute('aria-label', 'Spellbook')
  const model = {
    panel,
    command,
    scrollBook: createSpellScroll((action, value) => command(action, value)),
    used: new Map(),
    state: {},
    book: {},
    signature: '',
    pending: null,
    reusing: null,
    navigation: null,
    selected: null,
  }
  connect(model)
  return {
    update(next) {
      const wasBook = model.state.mode === 'spellbook'
      model.state = next
      settlePending(model, next, wasBook)
      if (next.mode !== 'spellbook') {
        close(model)
        return
      }
      if (!panel.isConnected) required(playArea, 'game area').append(panel)
      model.book = model.scrollBook.accept(next.spellbook || {}, heroOf(model))
      const key = JSON.stringify([
        model.book,
        model.used.get(heroOf(model)),
        model.reusing,
      ])
      if (key === model.signature) return
      model.signature = key
      render(model)
      useScreenComponents(panel)
      if (model.reusing) queueMicrotask(() => advanceReuse(model))
    },
    get active() {
      return panel.isConnected
    },
  }
}
