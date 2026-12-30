import { afterEach, expect, it, vi } from 'vitest'
import { waitFor, within } from 'storybook/test'
import { usePurchaseContext } from '../../web/ui/purchase-context.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'

interface MeasuredElement {
  clientWidth: number
  clientHeight: number
  getBoundingClientRect: () => { height: number }
}

interface MinimalTextMetrics {
  width: number
}

interface MinimalCanvasContext {
  measureText(text: string): MinimalTextMetrics
}

interface CanvasDouble {
  getContext(contextId: '2d'): MinimalCanvasContext | null
}

interface SheetParts {
  header: HTMLElement
  sheet: HTMLElement
}

interface TownFixture {
  app: HTMLElement
  gold: HTMLElement
  quantity: HTMLElement
  resources: HTMLElement
  openSheet: (height?: number) => SheetParts
}

const defaultLanguage = localeSession.language

afterEach(() => {
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  localeSession.language = defaultLanguage
  document.body.innerHTML = ''
})

function measure(
  element: MeasuredElement,
  width: number,
  height: number,
): void {
  Object.defineProperty(element, 'clientWidth', { value: width })
  Object.defineProperty(element, 'clientHeight', { value: height })
  element.getBoundingClientRect = (): { height: number } => ({ height })
}

function createElement(
  tag: string,
  className: string,
  ...children: Array<Node | string>
): HTMLElement {
  const element = document.createElement(tag)

  element.className = className
  element.append(...children)

  return element
}

function openTown(): TownFixture {
  localeSession.language = 'en'

  const quantity = createElement('span', 'resource-quantity', '500')
  const gold = createElement('span', '', quantity)

  gold.setAttribute('aria-label', 'Gold')

  const resources = createElement('div', 'mobile-resources', gold)
  const app = createElement(
    'main',
    '',
    createElement('div', 'mobile-top', resources),
  )

  app.dataset.mode = 'town'
  measure(app, 844, 390)
  document.body.append(app)

  const openSheet = (height: number = 48): SheetParts => {
    const header = createElement('header', 'sheet-head', 'Hall')

    measure(header, 200, height)

    const sheet = createElement('section', 'mobile-sheet', header)

    app.append(sheet)

    return { header, sheet }
  }

  return { app, gold, quantity, resources, openSheet }
}

const strips = (area: HTMLElement): HTMLElement[] =>
  within(area).queryAllByRole('list', {
    name: 'Available resources',
    hidden: true,
  })

it('moves the resources to the last sheet the player can use', () => {
  const { app, openSheet } = openTown()
  const first = openSheet()

  usePurchaseContext(app)

  expect(strips(first.header)).toHaveLength(1)

  const second = openSheet()

  usePurchaseContext(app)

  expect(strips(first.header)).toHaveLength(0)
  expect(strips(second.header)).toHaveLength(1)

  second.sheet.setAttribute('inert', '')
  usePurchaseContext(app)

  expect(strips(second.header)).toHaveLength(0)
  expect(strips(first.header)).toHaveLength(1)
})

it('ignores a sheet without height, without visibility or hidden from assistance', () => {
  const { app, openSheet } = openTown()
  const usable = openSheet()
  const flat = openSheet(0)
  const invisible = openSheet()

  invisible.header.style.visibility = 'hidden'

  const concealed = openSheet()

  concealed.sheet.setAttribute('aria-hidden', 'true')
  usePurchaseContext(app)

  expect(strips(usable.header)).toHaveLength(1)

  for (const { header } of [flat, invisible, concealed])
    expect(strips(header)).toHaveLength(0)
})

it('follows the kingdom quantities while the sheet stays open', async () => {
  const { app, gold, quantity, openSheet } = openTown()
  const { header } = openSheet()

  usePurchaseContext(app)

  expect(within(header).getByText('500')).toBeTruthy()

  quantity.textContent = '320'
  await waitFor(() => expect(within(header).getByText('320')).toBeTruthy())
  gold.setAttribute('aria-label', 'Gold: 320')
  await waitFor(() =>
    expect(
      within(header).getByRole('listitem', {
        name: 'Gold: 320',
        hidden: true,
      }),
    ).toBeTruthy(),
  )
})

it('shows the recruit reminder again when the town screen reopens', () => {
  const { app, openSheet } = openTown()
  const { header, sheet } = openSheet()
  const calendar = createElement('div', '')

  calendar.dataset.uiHeaderCalendar = ''
  calendar.dataset.days = '3'
  sheet.append(calendar)
  usePurchaseContext(app)

  expect(within(header).getByText('3d')).toBeTruthy()

  app.dataset.mode = 'map'
  usePurchaseContext(app)

  expect(within(header).queryByText('3d')).toBeNull()
  expect(strips(header)).toHaveLength(0)

  app.dataset.mode = 'town'
  usePurchaseContext(app)

  expect(within(header).getByText('3d')).toBeTruthy()
  expect(strips(header)).toHaveLength(1)
})

it('shares the header with a title only while the close button still fits', () => {
  let width = 176

  vi.spyOn<CanvasDouble, 'getContext'>(
    HTMLCanvasElement.prototype,
    'getContext',
  ).mockReturnValue({
    measureText: (): MinimalTextMetrics => ({ width }),
  })

  const { app, openSheet } = openTown()
  const sheet = createElement('section', 'mobile-sheet')
  const header = createElement(
    'header',
    'sheet-head',
    createElement('h2', '', 'Hall'),
  )

  measure(header, 240, 48)
  sheet.append(header)
  openSheet().sheet.replaceWith(sheet)
  usePurchaseContext(app)

  expect(header.dataset.purchaseCompactTitle).toBe('true')

  width = 177
  usePurchaseContext(app)

  expect(header.dataset.purchaseCompactTitle).toBe('false')
})

it('follows the new resource strip once the shell replaced the old one', async () => {
  const { app, quantity, resources, openSheet } = openTown()
  const { header } = openSheet()

  usePurchaseContext(app)

  const replacement = resources.cloneNode(true)

  resources.replaceWith(replacement)
  usePurchaseContext(app)
  quantity.textContent = '7'
  await Promise.resolve()

  expect(within(header).getByText('500')).toBeTruthy()

  if (!(replacement instanceof HTMLElement)) {
    throw new Error('Missing replacement resource strip')
  }

  within(replacement).getByText('500').textContent = '640'
  await waitFor(() => expect(within(header).getByText('640')).toBeTruthy())
})
