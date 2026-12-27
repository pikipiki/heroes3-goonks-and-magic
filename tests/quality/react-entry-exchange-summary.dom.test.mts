import { screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import {
  createExchangeSession,
  readChoice,
} from '../../generated/web/exchange-data.mjs'
import { mountExchangeSummary } from '../../generated/web/exchange-summary-view.mjs'
import {
  disposeMaterialRoot,
  showExchangeSummary,
  showExchangeToolbar,
} from '../../src/main.tsx'
import {
  disposeMaterialRoot as disposeNativeMaterialRoot,
  renderMaterialNodes,
} from '../../web/ui/mui-runtime.mjs'

import type { ExchangeSession } from '../../src/browser/exchange-data.mjs'

const summary = document.createElement('main')

beforeEach(() => {
  document.body.replaceChildren(summary)
})

afterEach(() => {
  disposeNativeMaterialRoot(summary, false)
  disposeMaterialRoot(summary, false)
})

it('mounts the exchange status before either hero has selected a route', () => {
  showExchangeSummary(summary, {
    titleLabel: undefined,
    descriptionLabel: undefined,
    statusLabel: 'Choose a unit to transfer.',
    route: undefined,
  })

  expect(screen.getByText('Choose a unit to transfer.')).toBeTruthy()
  expect(screen.queryByRole('heading')).toBeNull()
})

it('mounts the selected transfer route and its status through the shared entry point', () => {
  showExchangeSummary(summary, {
    titleLabel: 'Archers × 5',
    descriptionLabel: undefined,
    statusLabel: 'The creatures will join your army.',
    route: {
      direction: 'transfer',
      sourceName: 'Christian',
      destinationName: 'Valeska',
      placeLabel: undefined,
    },
  })

  expect(screen.getByRole('heading', { name: 'Archers × 5' })).toBeTruthy()
  expect(screen.getByText('Christian')).toBeTruthy()
  expect(screen.getByText('Valeska')).toBeTruthy()
  expect(screen.getByText('The creatures will join your army.')).toBeTruthy()
})

it('keeps the status when the engine no longer lists the selected destination', () => {
  const session: ExchangeSession = createExchangeSession()
  const detail = document.createElement('footer')
  const emptyArmy = { slots: [] }
  const emptyInventory = { slots: [], army: emptyArmy, roster: [] }

  session.heroes = [
    { ...emptyInventory, id: 21, name: 'Christian' },
    { ...emptyInventory, id: 24, name: 'Valeska' },
  ]
  session.source = { side: 0, slot: 1, id: 1 }
  session.destination = { side: 1, slot: 2, id: undefined }
  detail.className = 'exchange-detail'

  const choice = readChoice(session)

  renderMaterialNodes(summary, [detail])
  mountExchangeSummary(summary, {
    session,
    choice,
    french: false,
    portrait: describePortrait,
  })

  expect(screen.getByText('Available on your turn')).toBeTruthy()
  expect(screen.queryByText('→')).toBeNull()
})

function describePortrait(): string {
  return ''
}

it('mounts the exchange heading with its disabled close action', () => {
  showExchangeToolbar(summary, {
    title: 'Leave guards',
    close: { label: 'Finish arranging army', disabled: true },
  })

  const close = screen.getByRole('button', {
    name: 'Finish arranging army',
  })

  expect(screen.getByRole('heading', { name: 'Leave guards' })).toBeTruthy()
  expect(close.hasAttribute('disabled')).toBe(true)
})
