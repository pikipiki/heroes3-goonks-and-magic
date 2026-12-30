import { mountBrowserFixture } from './native-material-fixtures.mts'
import { within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createCampaignCatalogue } from '../../generated/web/campaign-catalogue.mjs'
import { orderCodes } from '../../generated/web/engine/order-codes.mjs'
import { setLanguage } from '../../generated/web/i18n.mjs'
import { disposeMaterialRoot } from '../../web/ui/mui-runtime.mjs'
import { setupUser } from './mobile-user-fixtures.mts'

const CAMPAIGNS = [{ index: 2, name: 'Dungeons and Devils' }]
const menu = document.createElement('main')
const view = within(menu)
const send = vi.fn()
const report = vi.fn<(error: Error) => void>()

beforeEach(() => {
  vi.stubGlobal('reportError', report)
  setLanguage('fr')
  document.body.replaceChildren(menu)
})

afterEach(() => {
  disposeMaterialRoot(menu, false)
  delete menu.dataset['kind']
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

it('mounts once, follows the state and the language', async () => {
  const { update } = createCampaignCatalogue(menu, send)

  update({ campaigns: CAMPAIGNS })

  const campaign = view.getByRole('button', { name: 'Dungeons and Devils' })

  update({ campaigns: CAMPAIGNS })
  setLanguage('en')

  expect(await view.findByRole('heading', { name: 'Campaigns' })).toBeTruthy()
  expect(view.getByRole('button', { name: 'Dungeons and Devils' })).toBe(
    campaign,
  )

  await setupUser().click(campaign)

  expect(send).toHaveBeenCalledExactlyOnceWith(orderCodes.chooseCampaign, 2)
})

it('reports a malformed catalogue and keeps the last valid one', () => {
  const { update } = createCampaignCatalogue(menu, send)

  update({ campaigns: CAMPAIGNS })
  update({ campaigns: [{ index: 'two' }] })

  expect(view.getByRole('button', { name: 'Dungeons and Devils' })).toBeTruthy()
  expect(report.mock.calls.map(([error]) => error.message)).toEqual([
    'Unexpected engine state: campaigns.#.index (invalid_type)',
    'Unexpected engine state: campaigns.#.name (invalid_type)',
  ])
})

it('removes the header that another screen moved out of its place', () => {
  const { update } = createCampaignCatalogue(menu, send)

  mountBrowserFixture(
    menu,
    '<div class="lobby-scroll"><header><h1>Ton aventure</h1></header></div>',
  )
  menu.prepend(view.getByRole('banner'))
  update({ campaigns: CAMPAIGNS })

  expect(
    view.getAllByRole('heading').map(({ textContent }) => textContent),
  ).toEqual(['Campagnes'])
})

it('gives the menu back to the other screens and returns to the list', () => {
  const { update } = createCampaignCatalogue(menu, send)

  update({ campaigns: CAMPAIGNS })
  menu.dataset['kind'] = 'menu'
  mountBrowserFixture(menu, '<button>Nouvelle partie</button>')

  expect(
    view.getAllByRole('button').map(({ textContent }) => textContent),
  ).toEqual(['Nouvelle partie'])

  update({ campaigns: CAMPAIGNS })

  expect(view.getByRole('button', { name: 'Dungeons and Devils' })).toBeTruthy()
  expect(view.queryByRole('button', { name: 'Nouvelle partie' })).toBeNull()
})
