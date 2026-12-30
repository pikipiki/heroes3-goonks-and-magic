import { required } from '../../src/browser/required-value.mts'
import { mountMaterialFixture } from './native-material-fixtures.mts'
import { screen, userEvent, waitFor, within } from 'storybook/test'
import { act } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { pressSliderKey } from './browser-signal-fixtures.mts'
import {
  createMaterialDialogBoundary,
  createMaterialField,
  disposeMaterialRoot,
  renderMaterialSelect,
  syncMaterialFields,
} from '../../src/providers/material/runtime.mjs'

afterEach(() => {
  for (const host of [...document.body.children]) {
    disposeMaterialRoot(host, false)
    host.remove()
  }

  vi.restoreAllMocks()
})

it('relays one native change per checkbox activation and accepts engine updates', async () => {
  const field = createMaterialField({ type: 'checkbox', checked: false })

  document.body.append(field.element)

  const values: boolean[] = []

  field.element.addEventListener('change', (event) => {
    if (!(event.target instanceof HTMLInputElement)) {
      throw new Error('Missing checkbox')
    }

    values.push(event.target.checked)
  })

  const user = userEvent.setup()

  await user.click(screen.getByRole('checkbox'))

  if (field.input === null) {
    throw new Error('Missing input')
  }

  expect(field.input.checked).toBe(true)
  expect(values).toEqual([true])

  act(() => {
    if (field.input === null) {
      throw new Error('Missing input')
    }

    field.input.checked = false
    field.input.disabled = true
    syncMaterialFields(field.element)
  })

  expect(field.input.checked).toBe(false)
  expect(field.input.disabled).toBe(true)

  await waitFor(() =>
    expect(screen.getByRole<HTMLInputElement>('checkbox').disabled).toBe(true),
  )
  await user.click(screen.getByRole('checkbox'))

  expect(values).toEqual([true])
})

it('reports a new slider value through both native bridge events', () => {
  const host = document.createElement('div')

  document.body.append(host)
  mountMaterialFixture(
    host,
    '<input type="range" min="0" max="10" value="4" aria-label="Volume">',
  )

  const slider = screen.getByRole<HTMLInputElement>('slider', {
    name: 'Volume',
  })
  const changes: [string, string][] = []

  for (const name of ['input', 'change']) {
    host.addEventListener(name, (event) => {
      if (!(event.target instanceof HTMLInputElement)) {
        throw new Error('Missing slider')
      }

      changes.push([event.type, event.target.value])
    })
  }

  pressSliderKey(slider, 'ArrowRight')

  expect(slider.value).toBe('5')
  expect(changes).toEqual([
    ['input', '5'],
    ['change', '5'],
  ])
})

it('passes the chosen option from the real MUI list to the native select adapter', async () => {
  const host = document.createElement('div')

  document.body.append(host)

  const onChange = vi.fn()

  renderMaterialSelect(host, {
    label: 'Faction',
    options: [
      { value: 'castle', label: 'Castle' },
      { value: 'tower', label: 'Tower' },
    ],
    value: 'castle',
    disabled: false,
    direction: 'down',
    onChange,
  })

  const user = userEvent.setup()
  const trigger = within(host).getByRole('combobox', { name: 'Faction' })

  vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(10, 10, 180, 36),
  )
  trigger.focus()
  await user.keyboard('{Enter}')

  const list = screen.getByRole('listbox')

  const directionHost = list.closest('[data-ui-select-direction]')

  if (!(directionHost instanceof HTMLElement)) {
    throw new Error('Missing select direction')
  }

  expect(directionHost.dataset.uiSelectDirection).toBe('down')

  screen.getByRole('option', { name: 'Tower' }).click()

  expect(onChange).toHaveBeenCalledExactlyOnceWith('tower')
})

it.each([
  { attributes: '', description: 'Pikemen', describedBy: null },
  {
    attributes: 'aria-label="Orrin, Pikemen" aria-describedby="instructions"',
    description: 'Orrin, Pikemen',
    describedBy: 'instructions',
  },
])(
  'shows the exchange tooltip $description and preserves the native button',
  async ({ attributes, description, describedBy }) => {
    vi.useFakeTimers()

    const host = document.createElement('div')

    document.body.append(host)
    mountMaterialFixture(
      host,
      `<button data-exchange-slot="0" ${attributes}>Pikemen</button><p id="instructions">Select a troop to transfer</p>`,
    )

    const slot = screen.getByRole('button', { name: description })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const selectTroop = vi.fn()

    slot.addEventListener('click', selectTroop)

    try {
      expect(slot.textContent).toBe('Pikemen')
      expect(slot.getAttribute('data-mui-component')).toBe('Button')

      await user.tab()

      expect(document.activeElement).toBe(slot)

      await user.hover(slot)
      await act(() => vi.advanceTimersByTimeAsync(200))

      const tip = screen.queryByRole('tooltip')

      expect(tip?.textContent).toBe(description)
      expect(slot.getAttribute('aria-describedby')).toBe(describedBy)
      expect(document.activeElement).toBe(slot)

      await user.keyboard('{Escape}')
      await act(() => vi.advanceTimersByTimeAsync(300))

      expect(screen.queryByRole('tooltip')).toBeNull()
      expect(document.activeElement).toBe(slot)

      await user.click(slot)

      expect(selectTroop).toHaveBeenCalledOnce()
    } finally {
      disposeMaterialRoot(host)
      vi.useRealTimers()
    }
  },
)

it('keeps the original native listener after a stable button style and state update', async () => {
  const host = document.createElement('div')

  document.body.append(host)
  mountMaterialFixture(
    host,
    '<button type="button" class="previous" disabled>Choose</button>',
  )

  const user = userEvent.setup()
  const button = screen.getByRole<HTMLButtonElement>('button', {
    name: 'Choose',
  })
  const onChoice = vi.fn()

  button.addEventListener('click', onChoice)
  button.className = 'previous town-shortcut town-shortcut'

  expect(
    [...button.classList].filter((name) => name === 'town-shortcut'),
  ).toEqual(['town-shortcut'])
  expect(button.disabled).toBe(true)

  await user.click(button)

  expect(onChoice).not.toHaveBeenCalled()

  mountMaterialFixture(
    host,
    '<button type="button" class="updated">Choose</button>',
    {
      stable: true,
    },
  )

  expect(screen.getByRole('button', { name: 'Choose' })).toBe(button)
  expect(button.classList.contains('previous')).toBe(false)
  expect(button.classList.contains('updated')).toBe(true)
  expect(button.classList.contains('town-shortcut')).toBe(true)
  expect(button.disabled).toBe(false)

  await user.click(button)

  expect(onChoice).toHaveBeenCalledTimes(1)
})

it('restores a native dialog to its new home and preserves attributes changed by the owner', () => {
  const play = document.createElement('section')

  play.className = 'mobile-play'

  const nextHome = document.createElement('section')
  const nativeRoot = document.createElement('section')

  nativeRoot.classList.add('MuiDialog-paper', 'native-panel')
  nativeRoot.setAttribute('aria-label', 'Original title')
  play.append(nativeRoot)
  document.body.append(play, nextHome)

  const boundary = createMaterialDialogBoundary(nativeRoot, {
    ariaLabel: 'Dialog title',
    transitionDuration: 0,
  })

  try {
    boundary.setOpen(true)

    expect(play.contains(boundary.dialogRoot)).toBe(true)
    expect(nativeRoot.getAttribute('aria-label')).toBe('Dialog title')
    expect(nativeRoot.classList.contains('MuiDialog-paper')).toBe(true)

    const dialog = boundary.dialogRoot
    const adoptedClasses = [...nativeRoot.classList]

    boundary.update({ ariaLabel: 'Updated dialog title' })

    expect(boundary.dialogRoot).toBe(dialog)
    expect(nativeRoot.getAttribute('aria-label')).toBe('Updated dialog title')
    expect([...nativeRoot.classList]).toEqual(adoptedClasses)

    boundary.setOpen(false)

    expect(nativeRoot.parentElement).toBe(play)

    nextHome.append(nativeRoot)
    boundary.setOpen(true)

    expect(nextHome.contains(boundary.dialogRoot)).toBe(true)

    nativeRoot.setAttribute('aria-label', 'Native title')
    boundary.dispose()

    expect(nativeRoot.parentElement).toBe(nextHome)
    expect(nativeRoot.getAttribute('aria-label')).toBe('Native title')
    expect([...nativeRoot.classList]).toEqual([
      'MuiDialog-paper',
      'native-panel',
    ])
  } finally {
    boundary.dispose()
  }
})

it('releases closed modal portals and keeps the original native control and listener across reopenings', async () => {
  vi.useFakeTimers()

  const home = document.createElement('main')
  const trigger = document.createElement('button')
  const nativeRoot = document.createElement('section')
  const nativeButton = document.createElement('button')

  nativeButton.textContent = 'Dismiss troop'

  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })

  const dialogs = () => within(home).queryAllByRole('dialog')

  const onNativeClick = vi.fn()

  nativeButton.addEventListener('click', onNativeClick)
  nativeRoot.append(nativeButton)
  home.append(trigger, nativeRoot)
  document.body.append(home)

  const boundary = createMaterialDialogBoundary(nativeRoot, {
    container: home,
    ariaLabel: 'Troop details',
    transitionDuration: 0,
  })

  try {
    for (let cycle = 1; cycle <= 3; cycle += 1) {
      trigger.focus()
      boundary.setOpen(true)

      expect(dialogs()).toHaveLength(1)

      const openedDialog = dialogs()[0]

      if (openedDialog === undefined) {
        throw new Error('Missing dialog')
      }

      expect(openedDialog.getAttribute('aria-label')).toBe('Troop details')

      if (nativeRoot.parentElement === null) {
        throw new Error('Missing dialog paper')
      }

      expect(
        nativeRoot.parentElement.hasAttribute('data-ui-dialog-paper-host'),
      ).toBe(true)

      await user.click(
        within(required(dialogs()[0], 'dialog')).getByRole('button', {
          name: 'Dismiss troop',
        }),
      )

      expect(onNativeClick).toHaveBeenCalledTimes(cycle)

      boundary.setOpen(false)
      await act(() => vi.advanceTimersByTimeAsync(100))

      expect(dialogs()).toHaveLength(0)
      expect(screen.queryByRole('presentation')).toBeNull()
      expect(nativeRoot.parentElement).toBe(home)
      expect(within(nativeRoot).getByRole('button')).toBe(nativeButton)
      expect(document.activeElement).toBe(trigger)
    }
  } finally {
    boundary.dispose()
    vi.useRealTimers()
  }

  expect([...home.children]).toEqual([trigger, nativeRoot])
})
