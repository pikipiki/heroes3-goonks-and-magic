import { bindPress } from './mobile-press.mjs'
import { required } from './required-value.mjs'
import {
  buttonMarkup,
  renderMarkup,
  restoreMovedActions,
} from './ui/material-components.mjs'
import { escapeUI } from './ui/primitives.mjs'

export function restoreHallHeader(panel: Element, leave: () => void): void {
  if (!panel.querySelector('.hall-return-dock')) return

  const title = required(
    panel.querySelector('.creature-view-head h2'),
    'hall title',
  ).textContent
  const label = required(
    panel.querySelector('[data-recruit-all]'),
    'recruit all button',
  ).textContent
  const recruit = buttonMarkup({
    label,
    attributes: 'data-recruit-all',
    variant: 'filled',
  })
  const close = buttonMarkup({
    label: '← Back',
    attributes: 'data-presentation-close aria-label="Back to previous screen"',
    variant: 'filled',
  })
  renderMarkup(
    panel,
    `<header class="creature-view-head"><h2>${escapeUI(title)}</h2>${recruit}${close}</header>`,
  )
  required(
    panel.querySelector('[data-recruit-all]'),
    'recruit all button',
  ).classList.add('primary')
  bindPress(
    required(
      panel.querySelector<HTMLButtonElement>('[data-presentation-close]'),
      'back button',
    ),
    leave,
  )
}

export function removeHallLayout(layout: Element): void {
  restoreMovedActions(layout)
  for (const canvas of layout.querySelectorAll('canvas')) {
    canvas.width = 0
    canvas.height = 0
  }

  layout.remove()
}
