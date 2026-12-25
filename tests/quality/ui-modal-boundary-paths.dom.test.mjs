import { screen, userEvent } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { useModalBoundary } from '../../web/ui/modal-boundary.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

const mountedBoundaries = []

function attachModal(root, contract) {
  const boundary = useModalBoundary(root, contract)

  mountedBoundaries.push(boundary)

  return boundary
}

afterEach(async () => {
  for (const boundary of mountedBoundaries.reverse()) boundary.dispose()

  mountedBoundaries.length = 0
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
  await Promise.resolve()
})

const settle = async () => {
  await Promise.resolve()
  await Promise.resolve()
}

async function pressEscape(root) {
  root.tabIndex = -1
  root.focus()
  await userEvent.keyboard('{Escape}')
}

function modalSection(className = '') {
  const section = document.createElement('section')

  section.className = className
  section.setAttribute('aria-modal', 'true')
  section.getClientRects = () => [{ width: 100, height: 100 }]

  return section
}

it('closes sheets on Escape through their enabled close button only', async () => {
  const sheet = modalSection('mobile-sheet')
  const close = document.createElement('button')

  close.dataset.ui = 'close-sheet'

  const clicks = vi.fn()

  close.addEventListener('click', clicks)
  sheet.append(close)
  document.body.append(sheet)

  const boundary = attachModal(sheet)

  expect(boundary.open).toBe(true)

  await pressEscape(sheet)

  expect(clicks).toHaveBeenCalledTimes(1)

  close.disabled = true
  await pressEscape(sheet)

  expect(clicks).toHaveBeenCalledTimes(1)

  close.remove()

  const setOpen = vi.spyOn(boundary, 'setOpen')

  await pressEscape(sheet)

  expect(setOpen).not.toHaveBeenCalled()
  expect(boundary.open).toBe(true)
})

it('ignores Escape for modals without a close control and backdrop clicks', async () => {
  const recovery = modalSection('session-recovery')

  document.body.append(recovery)

  const boundary = attachModal(recovery)

  await pressEscape(recovery)

  expect(boundary.open).toBe(true)

  const loose = modalSection()
  const heading = document.createElement('h2')

  heading.id = 'kept-title'
  loose.append(heading)
  document.body.append(loose)

  const looseBoundary = attachModal(loose)

  expect(loose.getAttribute('aria-labelledby')).toBe('kept-title')
  expect(useModalBoundary(loose, null)).toBe(looseBoundary)

  await pressEscape(loose)

  const [backdrop] = screen
    .getAllByRole('presentation', { hidden: true })
    .slice(-1)
  const setOpen = vi.spyOn(looseBoundary, 'setOpen')

  await userEvent.click(backdrop)

  expect(setOpen).not.toHaveBeenCalled()
  expect(looseBoundary.open).toBe(true)
})

it('keeps a closable sheet open when its backdrop is pressed', async () => {
  const sheet = modalSection('mobile-sheet')
  const close = document.createElement('button')

  close.dataset.ui = 'close-sheet'

  const clicks = vi.fn()

  close.addEventListener('click', clicks)
  sheet.append(close)
  document.body.append(sheet)

  const boundary = attachModal(sheet)
  const { nextElementSibling: surround } = screen.getByTestId('sentinelStart')

  expect(surround.contains(sheet)).toBe(true)

  await userEvent.click(surround)
  await settle()

  expect(clicks).not.toHaveBeenCalled()
  expect(boundary.open).toBe(true)
})

it('closes a modal hidden by a logical ancestor or its portal container', async () => {
  const holder = document.createElement('div')
  const section = modalSection()

  holder.append(section)
  document.body.append(holder)

  const boundary = attachModal(section)

  expect(boundary.open).toBe(true)

  holder.hidden = true
  await settle()

  expect(boundary.open).toBe(false)

  const app = document.createElement('div')

  app.id = 'mobile-app'
  app.dataset.sheet = 'recruit-all'

  const play = document.createElement('div')

  play.className = 'mobile-play'

  const sheet = modalSection('mobile-sheet')

  app.append(play, sheet)
  document.body.append(app)

  const sheetBoundary = attachModal(sheet)

  expect(sheetBoundary.open).toBe(true)
  expect(play.contains(sheet)).toBe(true)

  play.hidden = true
  await settle()

  expect(sheetBoundary.open).toBe(false)
})

it('closes a modal moved to the game shell when its original section is hidden', async () => {
  const app = document.createElement('div')

  app.id = 'mobile-app'

  const holder = document.createElement('div')
  const section = modalSection()

  holder.append(section)
  app.append(holder)
  document.body.append(app)

  const boundary = attachModal(section)

  expect(boundary.open).toBe(true)
  expect(holder.contains(section)).toBe(false)

  holder.hidden = true
  await settle()

  expect(boundary.open).toBe(false)
})

it('closes a modal whose parent dialog closes', async () => {
  const dialog = document.createElement('dialog')
  const section = modalSection()

  dialog.append(section)
  document.body.append(dialog)
  dialog.setAttribute('open', '')

  const boundary = attachModal(section)

  expect(boundary.open).toBe(true)

  dialog.removeAttribute('open')
  await settle()

  expect(boundary.open).toBe(false)
})

it('keeps a native dialog open when its cancel event is prevented', async () => {
  const dialog = document.createElement('dialog')

  dialog.getClientRects = () => [{ width: 100, height: 100 }]
  document.body.append(dialog)

  const boundary = attachModal(dialog)
  const preventCancel = vi.fn((event) => {
    event.preventDefault()
  })

  dialog.addEventListener('cancel', preventCancel, { once: true })
  dialog.showModal()

  expect(boundary.open).toBe(true)

  await pressEscape(dialog)

  expect(preventCancel).toHaveBeenCalledOnce()
  expect(dialog.open).toBe(true)

  await pressEscape(dialog)

  expect(dialog.open).toBe(false)
  expect(boundary.open).toBe(false)
})

it('returns a native dialog to its shadow root when the portal closes', () => {
  const host = document.createElement('div')
  const shadow = host.attachShadow({ mode: 'open' })
  const dialog = document.createElement('dialog')

  shadow.append(dialog)
  document.body.append(host)

  const boundary = attachModal(dialog)

  dialog.showModal()

  expect(boundary.open).toBe(true)
  expect(dialog.closest('.MuiDialog-root')).not.toBeNull()

  dialog.close()

  expect(boundary.open).toBe(false)
  expect(dialog.getRootNode()).toBe(shadow)
})

it('keeps a boundary registered when a second modal requests it during layout', () => {
  const first = modalSection()
  const second = modalSection()

  document.body.append(first, second)

  const rectangles = first.getClientRects()

  first.getClientRects = vi
    .fn()
    .mockImplementationOnce(() => {
      attachModal(second)

      return rectangles
    })
    .mockReturnValue(rectangles)

  const firstBoundary = attachModal(first)

  expect(firstBoundary.open).toBe(true)
  expect(mountedBoundaries).toHaveLength(2)

  const secondBoundary = useModalBoundary(second)

  expect(secondBoundary).toBe(mountedBoundaries[0])
  expect(secondBoundary.open).toBe(true)
})
