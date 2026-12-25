import { useState } from 'react'
import { expect, fn, screen } from 'storybook/test'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { getLanguage } from '../../browser/locale-state.mjs'
import { readMessage } from '../../i18n/messages'
import { fillMessage } from '../../utils/gameText'
import { MithrilPage } from './MithrilPage'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type { MithrilOffer } from '../../browser/engine/mithril-schema.mjs'
import type {
  MithrilServices,
  MithrilSession,
} from '../../browser/mithril-enhancements.mjs'
import type { MithrilPageProps } from './MithrilPage.types'

const PRICE_TITLE = 'Tarifs du mithril'
const PRICES = ['Mine : 1', 'Ville : 3']

const TOWN: MithrilOffer = {
  id: 7,
  name: 'Castle',
  kind: 8,
  choice: 0,
  cost: 3,
  available: true,
  active: false,
  protection: false,
  days: 0,
  x: 8,
  y: 9,
}

const EVIL_FOG_OFFER = { ...TOWN, choice: 2, cost: 5 }

const SITE_OFFERS: MithrilSession = {
  panel: {
    turn: true,
    mithrilEnabled: true,
    mithril: { revision: 1, amount: 12, offers: [TOWN, EVIL_FOG_OFFER] },
  },
  pending: false,
  pricesOpen: false,
  selectedTerrains: {},
}

const PRICE_TABLE: MithrilSession = {
  ...SITE_OFFERS,
  panel: {
    mithril: {
      revision: 1,
      amount: 12,
      information: {
        total: '12 Mithril',
        title: PRICE_TITLE,
        help: 'Le prix dépend du site.',
        prices: PRICES,
      },
    },
  },
}

function mithrilServices(initial: MithrilSession): MithrilServices {
  const state = createStateStore(initial)
  const actions = {
    togglePrices: fn(),
    selectTerrain: fn(),
    purchase: fn(),
    close: fn(),
  }

  return { state, actions }
}

function MithrilPreview({
  services: {
    state: initial,
    actions: { togglePrices, selectTerrain, purchase, close },
  },
}: MithrilPageProps): ReactElement {
  const [state] = useState(() => createStateStore(initial.read()))

  function changePricesVisibility(): void {
    const current = state.read()

    state.publish({ ...current, pricesOpen: !current.pricesOpen })
    togglePrices()
  }

  function changeTerrain(townId: number, terrain: number): void {
    const current = state.read()
    const selectedTerrains = { ...current.selectedTerrains, [townId]: terrain }

    state.publish({ ...current, selectedTerrains })
    selectTerrain(townId, terrain)
  }

  const actions = {
    togglePrices: changePricesVisibility,
    selectTerrain: changeTerrain,
    purchase,
    close,
  }

  return <MithrilPage services={{ state, actions }} />
}

const meta = {
  title: 'Pages/Mithril',
  component: MithrilPage,
  render: MithrilPreview,
  args: { services: mithrilServices(SITE_OFFERS) },
} satisfies Meta<typeof MithrilPage>

export default meta

type Story = StoryObj<typeof meta>

const changeSiegeTerrain: Story['play'] = async ({
  args: {
    services: {
      actions: { selectTerrain, purchase },
    },
  },
  canvas,
  userEvent,
}) => {
  const language = getLanguage()
  const terrain = readMessage('mithril.terrain', language)
  const terrainLabel = readMessage('mithril.terrain.evilFog', language)
  const amount = fillMessage(
    readMessage('mithril.amount', language),
    EVIL_FOG_OFFER.cost,
  )
  const purchaseLabel = fillMessage(
    readMessage('mithril.enhance', language),
    EVIL_FOG_OFFER.cost,
  )

  await userEvent.click(canvas.getByRole('combobox', { name: terrain }))
  await userEvent.click(
    await screen.findByRole('option', { name: terrainLabel + ' · ' + amount }),
  )

  await expect(selectTerrain).toHaveBeenCalledWith(
    TOWN.id,
    EVIL_FOG_OFFER.choice,
  )

  await userEvent.click(
    await canvas.findByRole('button', { name: purchaseLabel }),
  )

  await expect(purchase).toHaveBeenCalledWith(EVIL_FOG_OFFER)
}

const openPrices: Story['play'] = async ({
  args: {
    services: {
      actions: { togglePrices },
    },
  },
  canvas,
  userEvent,
}) => {
  const prices = canvas.getByRole('button', { name: PRICE_TITLE })

  await expect(prices).toHaveAttribute('aria-expanded', 'false')

  await userEvent.click(prices)

  await expect(togglePrices).toHaveBeenCalledOnce()
  await expect(prices).toHaveAttribute('aria-expanded', 'true')
  await expect(
    await canvas.findByRole('heading', { name: PRICE_TITLE }),
  ).toBeVisible()
  await expect(canvas.getAllByRole('listitem')).toHaveLength(PRICES.length)
}

export const TerrainDeSiege: Story = { play: changeSiegeTerrain }

export const TableDesTarifs: Story = {
  args: { services: mithrilServices(PRICE_TABLE) },
  play: openPrices,
}
