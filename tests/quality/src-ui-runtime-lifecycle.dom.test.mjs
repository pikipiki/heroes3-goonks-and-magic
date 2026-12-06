import { act } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import {
  createMaterialDialogBoundary,
  createMaterialElement,
  disposeMaterialRoot,
  renderMarkup,
  requestMaterialConfirmation,
  syncMaterialFields,
} from '../../src/ui/runtime.mjs'

afterEach(() => {
  for (const host of [...document.body.children]) {
    disposeMaterialRoot(host, false)
    host.remove()
  }
  vi.restoreAllMocks()
})

it('preserves original ownership when moving buttons across roots and observes disabled and disconnection', async () => {
  const first = document.createElement('div')
  const second = document.createElement('div')
  document.body.append(first, second)

  renderMarkup(first, '<button type="button" id="moved">Move</button>')
  const button = first.querySelector('button')
  button.removeAttribute('class')
  expect(button.className).toBe('')

  button.setAttribute('disabled', '')
  await Promise.resolve()
  expect(button.classList.contains('Mui-disabled')).toBe(true)

  renderMarkup(second, '<span class="slot"></span>')
  second.append(button)
  renderMarkup(second, '<span class="slot-updated"></span>', { stable: true })

  first.remove()
  await Promise.resolve()
  expect(second.isConnected).toBe(true)
})

it('handles default range/progress/rating/split-button/select/tooltip fallbacks', () => {
  const host = document.createElement('div')
  document.body.append(host)
  renderMarkup(
    host,
    [
      '<input type="range" class="bare-range">',
      '<input type="range" step="any" min="1" max="5" value="3" class="any-range">',
      '<progress value="0.5"></progress>',
      '<span data-ui-rating></span>',
      '<button type="button" data-exchange-slot>Swap troop</button>',
      '<div data-ui-split-button><button type="button">Go</button><select><option value="">Blank</option></select></div>',
      '<select id="empty-select"></select>',
    ].join(''),
  )

  const bareRange = host.querySelector('.bare-range input')
  const anyRange = host.querySelector('.any-range input')
  act(() => {
    bareRange.removeAttribute('min')
    bareRange.removeAttribute('max')
    bareRange.removeAttribute('step')
    syncMaterialFields(host)
    syncMaterialFields(host)
    anyRange.value = '4'
    syncMaterialFields(host)
  })
  expect(host.querySelector('[role="progressbar"]')).not.toBeNull()
  expect(host.querySelector('[data-exchange-slot]').textContent).toBe(
    'Swap troop',
  )
  expect(host.querySelector('#empty-select').options).toHaveLength(0)
})

it('forwards Escape on dialog boundaries, ignores nested modals and supports fallback body container', () => {
  const fragment = document.createDocumentFragment()
  const detachedRoot = document.createElement('section')
  detachedRoot.setAttribute('aria-label', 'Fallback label')
  fragment.append(detachedRoot)
  const onClose = vi.fn()

  const boundary = createMaterialDialogBoundary(detachedRoot, {
    onClose,
    transitionDuration: 0,
  })
  const neverOpened = createMaterialDialogBoundary(
    document.createElement('section'),
  )
  neverOpened.dispose()
  neverOpened.dispose()

  const unlabeledRoot = document.createElement('section')
  document.body.append(unlabeledRoot)
  const unlabeled = createMaterialDialogBoundary(unlabeledRoot, {
    transitionDuration: 0,
  })
  unlabeled.setOpen(true)
  unlabeled.dispose()

  try {
    boundary.setOpen(true)
    expect(document.body.contains(boundary.dialogRoot)).toBe(true)

    detachedRoot.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
    )
    expect(onClose).not.toHaveBeenCalled()

    const nestedModal = document.createElement('div')
    nestedModal.className = 'MuiModal-root'
    nestedModal.addEventListener('keydown', (event) => event.stopPropagation())
    const nestedChild = document.createElement('button')
    nestedModal.append(nestedChild)
    detachedRoot.append(nestedModal)
    const nestedEscape = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    })
    nestedChild.dispatchEvent(nestedEscape)
    expect(nestedEscape.defaultPrevented).toBe(false)
    expect(onClose).not.toHaveBeenCalled()

    nestedModal.remove()
    detachedRoot.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      }),
    )
    expect(onClose).toHaveBeenCalledTimes(1)
  } finally {
    boundary.dispose()
  }
})

it('ignores backdrop clicks and duplicate confirmations in prompts and cleans up isolated elements', async () => {
  const promise = requestMaterialConfirmation({
    title: 'Confirm',
    message: 'Proceed?',
    confirmLabel: 'Yes',
    cancelLabel: 'No',
  })
  const backdrop = document.querySelector('.MuiBackdrop-root')
  act(() => backdrop.click())

  const buttons = [...document.querySelectorAll('[role="dialog"] button')]
  act(() => {
    buttons[1].click()
    buttons[1].click()
  })
  expect(await promise).toBe(true)

  const detachedButton = createMaterialElement('button')
  const connectedButton = createMaterialElement('button')
  detachedButton.removeAttribute('class')
  expect(detachedButton.className).toBe('')

  document.body.append(connectedButton)
  await Promise.resolve()
  connectedButton.remove()
  await Promise.resolve()
  expect(connectedButton.isConnected).toBe(false)
})

it('releases each confirmation portal and restores focus before opening another', async () => {
  const scene = document.createElement('main')
  const opener = document.createElement('button')
  opener.textContent = 'Manage army'
  scene.append(opener)
  document.body.append(scene)
  opener.focus()

  for (const response of ['Cancel', 'Confirm', 'Cancel']) {
    const result = requestMaterialConfirmation({
      container: scene,
      title: 'Manage army',
      message: 'Keep these changes?',
      confirmLabel: 'Confirm',
      cancelLabel: 'Cancel',
    })
    const dialog = scene.querySelector('[role="dialog"]')
    expect(dialog.contains(document.activeElement)).toBe(true)
    expect(scene.querySelectorAll('[data-ui-material-prompt]')).toHaveLength(1)

    const action = [...dialog.querySelectorAll('button')].find(
      (button) => button.textContent === response,
    )
    action.click()
    expect(await result).toBe(response === 'Confirm')
    expect(scene.querySelector('[data-ui-material-prompt]')).toBeNull()
    expect(scene.querySelector('[role="dialog"]')).toBeNull()
    expect(scene.querySelector('.MuiBackdrop-root')).toBeNull()
    expect(document.activeElement).toBe(opener)
  }
})
