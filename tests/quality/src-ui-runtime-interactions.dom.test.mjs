import { act } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import {
  createMaterialDialogBoundary,
  createMaterialField,
  disposeMaterialRoot,
  renderMarkup,
  renderMaterialSelect,
  syncMaterialFields,
} from '../../src/ui/runtime.mjs'

afterEach(() => {
  for (const host of [...document.body.children]) {
    disposeMaterialRoot(host, false)
    host.remove()
  }
  vi.restoreAllMocks()
})

it('relays one native change per checkbox activation and accepts engine updates', () => {
  const field = createMaterialField({ type: 'checkbox', checked: false })
  document.body.append(field.element)
  const values = []
  field.element.addEventListener('change', (event) => {
    values.push(event.target.checked)
  })

  act(() => field.input.click())
  expect(field.input.checked).toBe(true)
  expect(values).toEqual([true])
  act(() => {
    field.input.checked = false
    field.input.disabled = true
    syncMaterialFields(field.element)
  })
  expect(field.input.checked).toBe(false)
  expect(field.input.disabled).toBe(true)
  expect(
    field.element
      .querySelector('.MuiCheckbox-root')
      .classList.contains('Mui-disabled'),
  ).toBe(true)
  field.input.click()
  expect(values).toEqual([true])
})

it('reports a new slider value through both native bridge events', () => {
  const host = document.createElement('div')
  document.body.append(host)
  renderMarkup(
    host,
    '<input type="range" min="0" max="10" value="4" aria-label="Volume">',
  )
  const slider = host.querySelector('input')
  const changes = []
  const browserInput = new Event('input', { bubbles: true })
  for (const name of ['input', 'change']) {
    host.addEventListener(name, (event) => {
      if (event !== browserInput) {
        changes.push([event.type, event.target.value])
      }
    })
  }
  const value = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    'value',
  )
  act(() => {
    value.set.call(slider, '7')
    slider.dispatchEvent(browserInput)
  })
  expect(slider.value).toBe('7')
  expect(changes).toEqual([
    ['input', '7'],
    ['change', '7'],
  ])
})

it('passes the chosen option from the real MUI list to the native select adapter', () => {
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
  const trigger = host.querySelector('[role="combobox"]')
  vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(10, 10, 180, 36),
  )
  act(() =>
    trigger.dispatchEvent(
      new MouseEvent('mousedown', { button: 0, bubbles: true }),
    ),
  )
  const list = document.querySelector('[role="listbox"]')
  expect(
    list.closest('[data-ui-select-direction]').dataset.uiSelectDirection,
  ).toBe('down')
  const tower = list.querySelector('[data-value="tower"]')
  act(() => tower.click())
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
    renderMarkup(
      host,
      `<button data-exchange-slot="0" ${attributes}>Pikemen</button><p id="instructions">Select a troop to transfer</p>`,
    )
    const slot = host.querySelector('button')
    const selectTroop = vi.fn()
    slot.addEventListener('click', selectTroop)

    try {
      expect(slot.textContent).toBe('Pikemen')
      expect(slot.getAttribute('data-mui-component')).toBe('Button')
      act(() => slot.focus())
      act(() =>
        slot.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })),
      )
      await act(() => vi.advanceTimersByTimeAsync(200))
      const tip = document.querySelector('[role="tooltip"]')
      expect(tip?.textContent).toBe(description)
      expect(slot.getAttribute('aria-describedby')).toBe(describedBy)
      expect(document.activeElement).toBe(slot)
      act(() =>
        slot.dispatchEvent(
          new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }),
        ),
      )
      await act(() => vi.advanceTimersByTimeAsync(300))
      expect(document.querySelector('[role="tooltip"]')).toBeNull()
      expect(document.activeElement).toBe(slot)
      act(() => slot.click())
      expect(selectTroop).toHaveBeenCalledOnce()
    } finally {
      disposeMaterialRoot(host)
      vi.useRealTimers()
    }
  },
)

it('keeps the original native listener after a stable button style and state update', () => {
  const host = document.createElement('div')
  document.body.append(host)
  renderMarkup(
    host,
    '<button type="button" class="previous" disabled>Choose</button>',
  )
  const button = host.querySelector('button')
  const onChoice = vi.fn()
  button.addEventListener('click', onChoice)
  button.className = 'previous town-shortcut town-shortcut'
  expect(
    [...button.classList].filter((name) => name === 'town-shortcut'),
  ).toEqual(['town-shortcut'])
  expect(button.disabled).toBe(true)
  button.click()
  expect(onChoice).not.toHaveBeenCalled()

  renderMarkup(host, '<button type="button" class="updated">Choose</button>', {
    stable: true,
  })
  expect(host.querySelector('button')).toBe(button)
  expect(button.classList.contains('previous')).toBe(false)
  expect(button.classList.contains('updated')).toBe(true)
  expect(button.classList.contains('town-shortcut')).toBe(true)
  expect(button.disabled).toBe(false)
  button.click()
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
      expect(home.querySelectorAll('.MuiModal-root')).toHaveLength(1)
      expect(
        nativeRoot.parentElement.hasAttribute('data-ui-dialog-paper-host'),
      ).toBe(true)
      nativeButton.click()
      expect(onNativeClick).toHaveBeenCalledTimes(cycle)

      boundary.setOpen(false)
      await act(() => vi.advanceTimersByTimeAsync(100))
      expect(home.querySelector('.MuiModal-root')).toBeNull()
      expect(nativeRoot.parentElement).toBe(home)
      expect(nativeRoot.querySelector('button')).toBe(nativeButton)
      expect(document.activeElement).toBe(trigger)
    }
  } finally {
    boundary.dispose()
    vi.useRealTimers()
  }
  expect(home.querySelector('[data-ui-dialog-boundary]')).toBeNull()
})
