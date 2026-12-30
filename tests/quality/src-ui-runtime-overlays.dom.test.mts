import { screen } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import {
  createMaterialDialogBoundary,
  createMaterialElement,
  createMaterialField,
  createMaterialMenu,
  disposeMaterialRoot,
  heroesTheme,
  renderMaterialSelect,
  requestMaterialConfirmation,
  requestMaterialNotice,
} from '../../src/providers/material/runtime.mjs'
import { playerControls, setupUser } from './mobile-user-fixtures.mts'

afterEach(() => {
  vi.useRealTimers()

  for (const element of [...document.body.children]) {
    disposeMaterialRoot(element, false)
    element.remove()
  }

  vi.restoreAllMocks()
})

it('renders material selects, popup menus, isolated elements and fields', async () => {
  expect(heroesTheme.palette).toBeTruthy()

  const selectHost = document.createElement('div')

  document.body.append(selectHost)

  const onChange = vi.fn()

  renderMaterialSelect(selectHost, {
    label: 'Faction',
    value: 'castle',
    disabled: false,
    direction: 'up',
    options: [
      { value: 'castle', label: 'Castle', icon: '/castle.png' },
      { value: 'tower', label: 'Tower', disabled: true },
    ],
    onChange,
  })

  expect(screen.getByRole('combobox', { name: 'Faction' })).toBeTruthy()

  const anchor = document.createElement('button')
  const menuHost = document.createElement('div')

  document.body.append(anchor, menuHost)

  const onClose = vi.fn()
  const menu = createMaterialMenu(menuHost, {
    anchor,
    container: document.body,
    role: 'menu',
    label: () => 'Actions',
    className: 'custom-menu',
    placement: 'top-end',
    onClose,
  })

  expect(menu.list).toBeTruthy()

  menu.show()
  menu.close()
  menu.dispose()

  const plainMenuHost = document.createElement('div')

  document.body.append(plainMenuHost)

  const plainMenu = createMaterialMenu(plainMenuHost, {
    anchor,
    container: document.body,
    role: 'menu',
    label: 'Plain',
    onClose,
  })

  plainMenu.dispose()

  const button = createMaterialElement('button')
  const link = createMaterialElement('a')
  const box = createMaterialElement()
  const paragraph = createMaterialElement('p')

  document.body.append(button, link, box, paragraph)
  await Promise.resolve()
  button.className = 'custom-btn MuiButton-root css-abc'

  expect(button.className).toContain('custom-btn')
  expect(paragraph.tagName).toBe('P')
  expect(paragraph.classList.contains('MuiTypography-body2')).toBe(true)

  button.remove()
  await Promise.resolve()

  const textField = createMaterialField({ type: 'text', value: 'hello' })
  const checkField = createMaterialField({ type: 'checkbox', checked: true })
  const emptyField = createMaterialField()

  document.body.append(
    textField.element,
    checkField.element,
    emptyField.element,
  )

  if (textField.input === null) {
    throw new Error('Missing textField.input')
  }

  expect(textField.input.value).toBe('hello')

  if (checkField.input === null) {
    throw new Error('Missing checkField.input')
  }

  expect(checkField.input.checked).toBe(true)
  expect(emptyField.input).toBeTruthy()
})

it('manages dialog boundaries, Escape forwarding, updates and disposal', async () => {
  const app = document.createElement('div')

  app.id = 'mobile-app'

  const nativeRoot = document.createElement('section')

  nativeRoot.setAttribute('aria-label', 'Sheet')
  nativeRoot.setAttribute('aria-describedby', 'original-hint')
  nativeRoot.style.setProperty('opacity', '0.9')

  const child = document.createElement('button')
  const originalHint = document.createElement('p')

  originalHint.id = 'original-hint'
  originalHint.textContent = 'Original instructions'

  const updatedHint = document.createElement('p')

  updatedHint.id = 'updated-hint'
  updatedHint.textContent = 'Updated instructions'
  nativeRoot.append(child, originalHint, updatedHint)
  app.append(nativeRoot)
  document.body.append(app)

  const onClose = vi.fn()
  const boundary = createMaterialDialogBoundary(nativeRoot, {
    onClose,
    transitionDuration: 0,
  })

  expect(boundary.open).toBe(false)

  boundary.setOpen(false)
  boundary.update({ ariaLabel: 'Updated sheet' })

  boundary.setOpen(true)

  expect(boundary.open).toBe(true)
  expect(boundary.anchor).toBeTruthy()
  expect(boundary.dialogRoot).toBeTruthy()
  expect(nativeRoot.getAttribute('aria-label')).toBe('Updated sheet')
  expect(nativeRoot.getAttribute('aria-describedby')).toBe(originalHint.id)

  const player = setupUser()

  child.focus()
  await player.keyboard('{Escape}')

  expect(onClose).toHaveBeenCalledOnce()

  const nestedModal = document.createElement('div')

  nestedModal.className = 'MuiModal-root'

  const nestedButton = document.createElement('button')

  nestedModal.append(nestedButton)
  nativeRoot.append(nestedModal)
  nestedButton.focus()
  await player.keyboard('{Escape}')

  expect(onClose).toHaveBeenCalledTimes(2)

  boundary.update({ ariaDescribedby: updatedHint.id })

  expect(nativeRoot.getAttribute('aria-describedby')).toBe(updatedHint.id)

  boundary.setOpen(false)

  expect(boundary.open).toBe(false)

  boundary.setOpen(true)
  boundary.dispose()
  boundary.dispose()
  boundary.setOpen(true)

  expect(nativeRoot.style.getPropertyValue('opacity')).toBe('0.9')
  expect(nativeRoot.getAttribute('aria-label')).toBe('Sheet')
  expect(nativeRoot.getAttribute('aria-describedby')).toBe(originalHint.id)
})

it('resolves confirmation and notice prompts via buttons and Escape', async () => {
  vi.useFakeTimers()

  const confirmPromise = requestMaterialConfirmation({
    title: 'Confirm',
    message: 'Proceed?',
    confirmLabel: 'Yes',
    cancelLabel: 'No',
  })

  await playerControls(screen.getByRole('dialog')).press('Yes')
  await vi.advanceTimersByTimeAsync(500)

  expect(await confirmPromise).toBe(true)

  const cancelPromise = requestMaterialConfirmation({
    title: 'Cancel test',
    message: 'Cancel?',
    confirmLabel: 'Yes',
    cancelLabel: 'No',
  })

  await playerControls(screen.getByRole('dialog')).press('No')
  await vi.advanceTimersByTimeAsync(500)

  expect(await cancelPromise).toBe(false)

  const noticePromise = requestMaterialNotice({
    title: 'Notice',
    message: 'Done',
    closeLabel: 'OK',
  })

  screen.getByRole('button', { name: 'OK' }).focus()
  await setupUser().keyboard('{Escape}')
  await vi.advanceTimersByTimeAsync(500)

  expect(await noticePromise).toBeUndefined()
})

it('restores a native dialog between its siblings and retains its existing paper class', () => {
  const scene = document.createElement('main')
  const previous = document.createElement('p')
  const following = document.createElement('p')
  const sheet = document.createElement('section')

  sheet.className = 'native-sheet MuiDialog-paper'
  sheet.setAttribute('role', 'region')
  sheet.setAttribute('aria-label', 'Hero sheet')

  const control = document.createElement('button')

  control.textContent = 'Inspect army'

  const inspect = vi.fn()

  control.addEventListener('click', inspect)
  sheet.append(control)
  scene.append(previous, sheet, following)
  document.body.append(scene)

  const dialog = createMaterialDialogBoundary(sheet, { transitionDuration: 0 })

  try {
    dialog.setOpen(true)

    if (dialog.dialogRoot === null) {
      throw new Error('Missing dialog.dialogRoot')
    }

    expect(dialog.dialogRoot.contains(sheet)).toBe(true)
    expect(sheet.getAttribute('role')).toBe('dialog')

    control.focus()

    expect(document.activeElement).toBe(control)

    control.click()

    expect(inspect).toHaveBeenCalledOnce()

    dialog.setOpen(false)

    expect(sheet.previousElementSibling).toBe(previous)
    expect(sheet.nextElementSibling).toBe(following)

    dialog.setOpen(true)

    expect(sheet.firstElementChild).toBe(control)
  } finally {
    dialog.dispose()
  }

  expect([...scene.children]).toEqual([previous, sheet, following])
  expect(sheet.className).toBe('native-sheet MuiDialog-paper')
  expect(sheet.getAttribute('role')).toBe('region')
  expect(sheet.getAttribute('aria-label')).toBe('Hero sheet')
})
