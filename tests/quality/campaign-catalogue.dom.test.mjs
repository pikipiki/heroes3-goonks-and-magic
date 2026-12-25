import { within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createCampaignCatalogue } from '../../web/campaign-catalogue.mjs'
import { setLanguage } from '../../web/i18n.mjs'
import { disposeMaterialRoot, renderMarkup } from '../../web/ui/mui-runtime.mjs'
import { setupUser } from './mobile-user-fixtures.mjs'

let menu
let send
let catalogue

beforeEach(() => {
  vi.stubGlobal('reportError', vi.fn())
  setLanguage('fr')
  menu = document.createElement('div')
  document.body.replaceChildren(menu)
  send = vi.fn()
  catalogue = createCampaignCatalogue(menu, send)
})
afterEach(() => {
  disposeMaterialRoot(menu, false)
  vi.unstubAllGlobals()
})

const campaigns = [{ index: 2, name: 'Dungeons and Devils' }]

const view = () => within(menu)

it('mounts once, follows the state and the language', async () => {
  catalogue.update({ campaigns })

  const campaign = view().getByRole('button', { name: 'Dungeons and Devils' })

  catalogue.update({ campaigns })
  setLanguage('en')

  expect(await view().findByRole('heading', { name: 'Campaigns' })).toBeTruthy()
  expect(view().getByRole('button', { name: 'Dungeons and Devils' })).toBe(
    campaign,
  )

  await setupUser().click(campaign)

  expect(send).toHaveBeenCalledExactlyOnceWith(52, 2)
})

it('reports a malformed catalogue and keeps the last valid one', () => {
  catalogue.update({ campaigns })
  catalogue.update({ campaigns: [{ index: 'two' }] })

  expect(
    view().getByRole('button', { name: 'Dungeons and Devils' }),
  ).toBeTruthy()
  expect(reportError.mock.calls.map(([error]) => error.message)).toEqual([
    'Unexpected engine state: campaigns.#.index (invalid_type)',
    'Unexpected engine state: campaigns.#.name (invalid_type)',
  ])
})

it('removes the header that another screen moved out of its place', () => {
  renderMarkup(
    menu,
    '<div class="lobby-scroll"><header><h1>Ton aventure</h1></header></div>',
  )
  menu.prepend(view().getByRole('banner'))
  catalogue.update({ campaigns })

  expect(
    view()
      .getAllByRole('heading')
      .map((item) => item.textContent),
  ).toEqual(['Campagnes'])
})

it('gives the menu back to the other screens and returns to the list', () => {
  catalogue.update({ campaigns })
  menu.dataset.kind = 'menu'
  renderMarkup(menu, '<button data-ui="new-game">Nouvelle partie</button>')

  expect(
    view()
      .getAllByRole('button')
      .map((item) => item.textContent),
  ).toEqual(['Nouvelle partie'])

  catalogue.update({ campaigns })

  expect(
    view().getByRole('button', { name: 'Dungeons and Devils' }),
  ).toBeTruthy()
  expect(view().queryByRole('button', { name: 'Nouvelle partie' })).toBeNull()
})
