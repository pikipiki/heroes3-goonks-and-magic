import { it, expect, vi, afterEach } from 'vitest'
import { within } from 'storybook/test'
import { installNativeDialog } from '../../web/ui/native-dialog.mjs'
import {
  usePurchaseContext,
  renderAvailableResources,
  renderRecruitCalendar,
} from '../../web/ui/purchase-context.mjs'
import { useModalBoundary } from '../../web/ui/modal-boundary.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { setupUser } from './mobile-user-fixtures.mts'

const defaultLanguage = localeSession.language

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  localeSession.language = defaultLanguage
  document.body.innerHTML = ''
})

it('shims native dialog show, showModal, close events and descriptor restoration', async () => {
  const nonDialog = document.createElement('div')

  expect(installNativeDialog(nonDialog, { setOpen: vi.fn() })).toBeNull()

  const dialog = document.createElement('dialog')

  const customShow = () => {}

  Object.defineProperty(dialog, 'show', {
    configurable: true,
    writable: true,
    value: customShow,
  })

  const callsA = []
  const callsB = []
  const shim = installNativeDialog(dialog, {
    setOpen: (val) => callsA.push(val),
  })

  expect(
    installNativeDialog(dialog, { setOpen: (val) => callsB.push(val) }),
  ).toBe(shim)

  expect(() => dialog.show()).toThrow('not connected')

  document.body.append(dialog)
  dialog.close()

  expect(callsB).toEqual([])

  const closeEvents = []

  dialog.addEventListener('close', () => closeEvents.push(dialog.returnValue))
  dialog.showModal()

  expect(dialog.open).toBe(true)
  expect(callsB).toEqual([true])

  dialog.close('ok')

  expect(dialog.open).toBe(false)
  expect(callsB).toEqual([true, false])

  await Promise.resolve()

  expect(closeEvents).toEqual(['ok'])

  dialog.show()
  dialog.close()
  await Promise.resolve()

  expect(closeEvents).toHaveLength(2)

  shim.dispose()
  shim.dispose()

  expect(dialog.show).toBe(customShow)
})

function mockCanvasMeasureText() {
  const origCreate = document.createElement.bind(document)

  vi.spyOn(document, 'createElement').mockImplementation((tag) => {
    const element = origCreate(tag)

    if (tag === 'canvas') {
      element.getContext = () => ({
        font: '',
        measureText: (txt) => ({ width: txt.length * 8 }),
      })
    }

    return element
  })
}

it('synchronizes purchase context resources, compact titles and recruit calendars', async () => {
  mockCanvasMeasureText()

  const app = document.createElement('div')

  app.id = 'mobile-app'
  app.dataset.mode = 'town'

  const top = document.createElement('div')

  top.className = 'mobile-top'

  const resources = document.createElement('div')

  resources.className = 'mobile-resources'
  resources.innerHTML =
    '<span data-resource="gold" aria-label="Gold 500"><img src="g.png"><span class="resource-quantity">500</span></span>' +
    '<span data-resource="wood" aria-label="Wood 0"><img src="w.png" hidden></span>'

  const calendar = document.createElement('div')

  calendar.className = 'mobile-calendar'
  calendar.dataset.recruitDays = '4'
  top.append(resources, calendar)

  const sheet = document.createElement('section')

  sheet.className = 'mobile-sheet'

  const head = document.createElement('header')

  head.className = 'sheet-head'
  head.innerHTML = '<div class="ui-heading"><h2>Hall</h2></div>'
  Object.defineProperty(head, 'clientWidth', { configurable: true, value: 300 })
  Object.defineProperty(head, 'getBoundingClientRect', {
    value: () => ({ height: 48 }),
  })
  sheet.append(head)
  app.append(top, sheet)
  document.body.append(app)

  Object.defineProperty(app, 'clientWidth', { configurable: true, value: 390 })
  Object.defineProperty(app, 'clientHeight', { configurable: true, value: 844 })

  expect(usePurchaseContext(app)).toBe(false)

  Object.defineProperty(app, 'clientWidth', { configurable: true, value: 844 })
  Object.defineProperty(app, 'clientHeight', { configurable: true, value: 390 })

  expect(usePurchaseContext(app)).toBe(true)
  expect(
    within(head).getByRole('list', {
      name: 'Available resources',
      hidden: true,
    }),
  ).toBeTruthy()
  expect(head.dataset.purchaseCompactTitle).toBe('true')

  const cue = within(head).getByText(/Recruits|Recrues/)

  const provider = document.createElement('div')

  provider.setAttribute('data-ui-header-calendar', '')
  provider.dataset.days = '0'
  sheet.append(provider)
  usePurchaseContext(app)

  expect(within(head).queryByText(/Recruits|Recrues/)).toBeNull()
  expect(cue.isConnected).toBe(false)

  provider.dataset.days = '6'
  provider.setAttribute('data-compact-title', '')
  usePurchaseContext(app)

  expect(within(head).getByText(/Recruits|Recrues/)).not.toBe(cue)

  const prog = document.createElement('section')

  prog.className = 'progression-page'

  const progHead = document.createElement('header')

  progHead.innerHTML = '<div class="ui-heading"><h2>Up</h2><p>Sub</p></div>'
  Object.defineProperty(progHead, 'clientWidth', {
    configurable: true,
    value: 300,
  })
  progHead.getBoundingClientRect = () => ({ height: 40 })
  prog.append(progHead)
  app.append(prog)
  usePurchaseContext(app)

  expect(progHead.dataset.purchaseCompactTitle).toBe('false')

  progHead.innerHTML = ''
  usePurchaseContext(app)
  Object.defineProperty(progHead, 'clientWidth', {
    configurable: true,
    value: 120,
  })
  usePurchaseContext(app)
  resources.setAttribute('aria-label', 'updated')
  await Promise.resolve()
})

it('preserves purchase headers inside open MUI dialogs and cleans up when hidden', () => {
  mockCanvasMeasureText()

  const app = document.createElement('div')

  app.id = 'mobile-app'
  app.dataset.mode = 'town'
  Object.defineProperty(app, 'clientWidth', { configurable: true, value: 844 })
  Object.defineProperty(app, 'clientHeight', { configurable: true, value: 390 })

  const top = document.createElement('div')

  top.className = 'mobile-top'

  const resources = document.createElement('div')

  resources.className = 'mobile-resources'
  top.append(resources)

  const ariaWrap = document.createElement('div')

  ariaWrap.setAttribute('aria-hidden', 'true')

  const dlg = document.createElement('div')

  dlg.className = 'MuiDialog-root'

  const dlgSheet = document.createElement('section')

  dlgSheet.className = 'mobile-sheet'

  const dlgHead = document.createElement('header')

  dlgHead.className = 'sheet-head'
  dlgHead.innerHTML = '<h2>In Dialog</h2>'
  Object.defineProperty(dlgHead, 'clientWidth', {
    configurable: true,
    value: 300,
  })
  dlgHead.getBoundingClientRect = () => ({ height: 40 })
  dlgSheet.append(dlgHead)
  dlg.append(dlgSheet)
  ariaWrap.append(dlg)
  app.append(top, ariaWrap)
  document.body.append(app)

  usePurchaseContext(app)

  expect(dlgHead.classList.contains('ui-purchase-header')).toBe(true)

  dlgSheet.hidden = true
  usePurchaseContext(app)

  expect(dlgHead.classList.contains('ui-purchase-header')).toBe(false)

  dlgSheet.hidden = false
  usePurchaseContext(app)
  dlgHead.remove()
  usePurchaseContext(app)
  dlgSheet.append(dlgHead)
  usePurchaseContext(app)

  expect(
    within(dlgHead).getAllByRole('list', {
      name: 'Available resources',
      hidden: true,
    }),
  ).toHaveLength(1)

  resources.remove()
  usePurchaseContext(app)
})

it('renders available resource strips and recruit calendar cues idempotently', () => {
  const resources = document.createElement('div')

  resources.innerHTML =
    '<span data-resource="gold" aria-label="Gold 500"><img src="g.png"><span class="resource-quantity">500</span></span>' +
    '<span data-resource="wood" aria-label="Wood 0"><img src="w.png" hidden></span>' +
    '<span data-resource="ore"><span class="resource-quantity">25</span></span>'

  const host = document.createElement('div')

  renderAvailableResources(host, resources)
  renderAvailableResources(host, resources)

  const view = renderRecruitCalendar(host, null, 3)

  expect(renderRecruitCalendar(host, view, 3)).toBe(view)

  const ore = within(host).getByRole('listitem', { name: '' })

  expect(within(ore).getByText('25')).toBeTruthy()

  const cue = within(view).getByText(/3\s?(d|j)/)

  expect(renderRecruitCalendar(host, view, 0)).toBeNull()
  expect(renderRecruitCalendar(host, null, Number.NaN)).toBeNull()
  expect(view.parentElement).toBeNull()
  expect(view.contains(cue)).toBe(false)
})

it('manages MUI modal boundaries for dialogs, sheets, Escape closing and detachment', async () => {
  const plain = document.createElement('div')

  document.body.append(plain)

  expect(useModalBoundary(plain)).toBeUndefined()

  const app = document.createElement('div')

  app.id = 'mobile-app'
  app.dataset.sheet = 'recruit-all'

  const play = document.createElement('div')

  play.className = 'mobile-play'

  const sheet = document.createElement('section')

  sheet.className = 'mobile-sheet'

  const title = document.createElement('h2')

  title.textContent = 'Recruit'

  const closeBtn = document.createElement('button')

  closeBtn.dataset.ui = 'close-sheet'

  const closedClicks = []

  closeBtn.addEventListener('click', () => closedClicks.push('sheet'))
  sheet.append(title, closeBtn)
  app.append(play, sheet)
  document.body.append(app)
  sheet.getClientRects = () => [{ width: 100, height: 100 }]

  const sheetBoundary = useModalBoundary(sheet)

  expect(sheetBoundary.open).toBe(true)
  expect(sheet.getAttribute('aria-labelledby')).toBe(title.id)

  useModalBoundary(sheet, {
    name: 'sheet',
    modal: true,
    close: '[data-ui=close-sheet]',
  })
  await setupUser().keyboard('{Escape}')

  expect(closedClicks).toEqual(['sheet'])

  sheet.hidden = true
  await vi.waitFor(() => expect(sheetBoundary.open).toBe(false))

  sheet.style.visibility = 'hidden'
  sheet.hidden = false
  useModalBoundary(sheet)

  expect(sheetBoundary.open).toBe(false)

  sheet.style.visibility = ''
  sheet.style.display = 'none'
  useModalBoundary(sheet)

  expect(sheetBoundary.open).toBe(false)

  sheet.style.display = ''

  const hiddenAncestor = document.createElement('div')

  hiddenAncestor.hidden = true

  const dialog = document.createElement('dialog')

  dialog.getClientRects = () => [{ width: 100, height: 100 }]
  hiddenAncestor.append(dialog)
  document.body.append(hiddenAncestor)

  const dlgBoundary = useModalBoundary(dialog)

  expect(dlgBoundary.open).toBe(false)

  hiddenAncestor.hidden = false
  dialog.showModal()
  await Promise.resolve()

  expect(dlgBoundary.open).toBe(true)

  dialog.close()
  await vi.waitFor(() => expect(dlgBoundary.open).toBe(false))

  sheet.remove()
  hiddenAncestor.remove()
  await Promise.resolve()
  await Promise.resolve()
})
