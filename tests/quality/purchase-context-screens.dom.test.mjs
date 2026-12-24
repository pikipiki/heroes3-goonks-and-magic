import { afterEach, expect, it } from 'vitest'
import { waitFor, within } from 'storybook/test'
import { usePurchaseContext } from '../../web/ui/purchase-context.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'

const defaultLanguage = localeSession.language

afterEach(() => {
  installScreenComponents().dispose()
  localeSession.language = defaultLanguage
  document.body.innerHTML = ''
})

function measure(element, width, height) {
  Object.defineProperty(element, 'clientWidth', { value: width })
  Object.defineProperty(element, 'clientHeight', { value: height })
  element.getBoundingClientRect = () => ({ height })
}

function createElement(tag, className, ...children) {
  const element = document.createElement(tag)
  element.className = className
  element.append(...children)
  return element
}

function openTown() {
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
  const openSheet = (height = 48) => {
    const header = createElement('header', 'sheet-head', 'Hall')
    measure(header, 200, height)
    const sheet = createElement('section', 'mobile-sheet', header)
    app.append(sheet)
    return { header, sheet }
  }
  return { app, gold, quantity, openSheet }
}

const strips = (area) =>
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
