import { required } from '../../src/browser/required-value.mts'
import { mountMaterialFixture } from './native-material-fixtures.mts'
import { screen, userEvent, within } from 'storybook/test'
import { act } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import {
  createMaterialDialogBoundary,
  createMaterialElement,
  disposeMaterialRoot,
  requestMaterialConfirmation,
  syncMaterialFields,
} from '../../src/providers/material/runtime.mjs'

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

  mountMaterialFixture(first, '<button type="button" id="moved">Move</button>')

  const button = screen.getByRole('button', { name: 'Move' })

  button.removeAttribute('class')

  expect(button.className).toBe('')

  button.setAttribute('disabled', '')
  await Promise.resolve()

  expect(button.classList.contains('Mui-disabled')).toBe(true)

  mountMaterialFixture(second, '<span class="slot"></span>')
  second.append(button)
  mountMaterialFixture(second, '<span class="slot-updated"></span>', {
    stable: true,
  })

  first.remove()
  await Promise.resolve()

  expect(second.isConnected).toBe(true)
})

it('handles default range/progress/rating/split-button/select/tooltip fallbacks', () => {
  const host = document.createElement('div')

  document.body.append(host)
  mountMaterialFixture(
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

  const [bareRange, anyRange] = screen.getAllByRole('slider')

  act(() => {
    if (!(bareRange instanceof HTMLInputElement)) {
      throw new Error('Missing bare slider')
    }

    bareRange.removeAttribute('min')
    bareRange.removeAttribute('max')
    bareRange.removeAttribute('step')
    syncMaterialFields(host)
    syncMaterialFields(host)

    if (!(anyRange instanceof HTMLInputElement)) {
      throw new Error('Missing slider with fractional steps')
    }

    anyRange.value = '4'
    syncMaterialFields(host)
  })

  expect(screen.getByRole('progressbar')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Swap troop' })).toBeTruthy()

  const [emptySelect] = screen
    .getAllByRole<HTMLSelectElement>('combobox', { hidden: true })
    .filter((field) => field.id === 'empty-select')

  if (emptySelect === undefined) {
    throw new Error('Missing empty selector')
  }

  expect(emptySelect.options).toHaveLength(0)
})

it('forwards Escape on dialog boundaries, ignores nested modals and supports fallback body container', async () => {
  const fragment = document.createDocumentFragment()
  const detachedRoot = document.createElement('section')

  detachedRoot.setAttribute('aria-label', 'Fallback label')
  fragment.append(detachedRoot)

  const ownButton = document.createElement('button')

  detachedRoot.append(ownButton)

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

    const user = userEvent.setup()

    ownButton.focus()
    await user.keyboard('a')

    expect(onClose).not.toHaveBeenCalled()

    const nestedModal = document.createElement('div')

    nestedModal.className = 'MuiModal-root'

    const nestedKeys: KeyboardEvent[] = []

    nestedModal.addEventListener('keydown', (event) => {
      nestedKeys.push(event)
      event.stopPropagation()
    })

    const nestedChild = document.createElement('button')

    nestedModal.append(nestedChild)
    detachedRoot.append(nestedModal)
    nestedChild.focus()
    await user.keyboard('{Escape}')

    expect(nestedKeys).toHaveLength(1)

    if (nestedKeys[0] === undefined) {
      throw new Error('Missing Escape event')
    }

    expect(nestedKeys[0].defaultPrevented).toBe(false)
    expect(onClose).not.toHaveBeenCalled()

    nestedModal.remove()
    ownButton.focus()
    await user.keyboard('{Escape}')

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
  const user = userEvent.setup()

  await user.click(
    required(
      required(screen.getAllByRole('presentation')[0], 'presentation')
        .firstElementChild,
      'backdrop',
    ),
  )

  const accept = screen.getByRole('button', { name: 'Yes' })

  await user.dblClick(accept)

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

  const user = userEvent.setup()

  for (const response of ['Cancel', 'Confirm', 'Cancel']) {
    const result = requestMaterialConfirmation({
      container: scene,
      title: 'Manage army',
      message: 'Keep these changes?',
      confirmLabel: 'Confirm',
      cancelLabel: 'Cancel',
    })
    const dialog = screen.getByRole('dialog', { name: 'Manage army' })

    expect(dialog.contains(document.activeElement)).toBe(true)
    expect(screen.getAllByRole('dialog', { hidden: true })).toEqual([dialog])

    await user.click(within(dialog).getByRole('button', { name: response }))

    expect(await result).toBe(response === 'Confirm')
    expect(screen.queryByRole('dialog', { hidden: true })).toBeNull()
    expect([...scene.children]).toEqual([opener])
    expect(document.activeElement).toBe(opener)
  }
})
