import { screen, userEvent } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  disposeMaterialRoot,
  showArmyUpgradePage,
  showBattleResult,
  showCampaignSetup,
  showHeroArtifactCard,
  showHeroArtifactInventory,
  showMithril,
  showOnlineLogin,
  showProgression,
  showRecruitmentBatch,
  showRecruitmentHall,
  showSpellbook,
} from '../../src/main.tsx'
import { createProgressionSession } from '../../generated/web/progression-session.mjs'
import { createSpellbookSession } from '../../generated/web/spellbook-session.mjs'
import { createStateStore } from '../../src/browser/engine/state-store.mts'
import { towerOf } from './progression-fixtures.mts'
import type { HeroArtifactCardState } from '../../src/components/hero/HeroArtifactCard/HeroArtifactCard.types'
import type { HeroArtifactInventoryState } from '../../src/components/hero/HeroArtifactInventory/HeroArtifactInventory.types'

const menu = document.createElement('main')

beforeEach(() => {
  document.body.replaceChildren(menu)
})

afterEach(() => {
  disposeMaterialRoot(menu, false)
})

it('shows the preparation of a campaign', () => {
  showCampaignSetup(menu, {
    state: createStateStore({
      stage: 'loading',
      screen: {},
      starting: false,
      requested: null,
    }),
    actions: {
      leave: vi.fn(),
      skipIntroduction: vi.fn(),
      chooseChapter: vi.fn(),
      chooseBonus: vi.fn(),
      chooseDifficulty: vi.fn(),
      start: vi.fn(),
    },
  })

  expect(screen.getByRole('status')).toBeTruthy()
})

it('mounts the army upgrade view through the browser entry', () => {
  const state = createStateStore({
    rows: [],
    prices: [],
    status: 'Calculating evolutions',
    unavailable: false,
    pending: false,
    canConfirm: false,
  })

  showArmyUpgradePage(menu, {
    state,
    actions: { confirm: vi.fn(), close: vi.fn() },
    paintCanvas: vi.fn(),
  })

  expect(screen.getByRole('status').textContent).toBe('Calculating evolutions')
  expect(
    screen.getByRole('button', {
      name: /Confirm upgrades|Confirmer les améliorations/u,
    }),
  ).toHaveProperty('disabled', true)
})

it('mounts and removes the artefact details and the separate action dock', async () => {
  const confirm = vi.fn()
  const state = createStateStore<HeroArtifactCardState>({
    title: 'Moving: Helm',
    description: 'Destination: Head',
    controls: {
      kind: 'move',
      confirmLabel: 'Confirm',
      confirmDisabled: false,
      cancelLabel: 'Cancel',
    },
  })

  showHeroArtifactCard(menu, {
    state,
    actions: { move: vi.fn(), combine: vi.fn(), confirm, cancel: vi.fn() },
    dock: document.body,
  })

  const heading = screen.getByRole('heading', { name: 'Moving: Helm' })
  const confirmation = screen.getByRole('button', { name: 'Confirm' })

  expect(heading).toBeTruthy()

  await userEvent.click(confirmation)

  expect(confirm).toHaveBeenCalledOnce()

  disposeMaterialRoot(menu, false)

  expect(screen.queryByRole('heading', { name: 'Moving: Helm' })).toBeNull()
  expect(screen.queryByRole('button', { name: 'Confirm' })).toBeNull()
})

it('activates the available backpack slot with its raw engine position', async () => {
  const selectSlot = vi.fn()
  const state = createStateStore<HeroArtifactInventoryState>({
    kind: 'backpack',
    help: 'Choose a backpack slot.',
    slots: [
      {
        slot: 19,
        caption: 'Backpack 1',
        accessibleLabel: 'Backpack 1: Boots',
        label: 'Boots',
        artwork: { icon: 0 },
        pressed: true,
        disabled: false,
        canReceive: true,
      },
      {
        slot: 20,
        caption: 'Backpack 2',
        accessibleLabel: 'Backpack 2: Empty',
        label: 'Empty',
        artwork: null,
        pressed: false,
        disabled: true,
        canReceive: false,
      },
    ],
  })

  showHeroArtifactInventory(menu, { state, selectSlot })

  const boots = screen.getByRole('button', {
    name: 'Backpack 1: Boots',
    pressed: true,
  })
  const blocked = screen.getByRole('button', { name: 'Backpack 2: Empty' })

  await userEvent.click(blocked)
  await userEvent.click(boots)

  expect(selectSlot).toHaveBeenCalledExactlyOnceWith(19)
})

it('shows the result of a battle', () => {
  showBattleResult(menu, {
    state: createStateStore({
      report: { won: true, description: 'A glorious victory!', sides: [] },
      confirming: false,
    }),
    titleId: 'battle-result-title',
    confirm: vi.fn(),
  })

  expect(screen.getByText('A glorious victory!')).toBeTruthy()
})

it('shows the sign in of the online game', () => {
  showOnlineLogin(menu, {
    state: createStateStore({
      login: { onlineHasAccount: true },
      playerName: '',
      submitting: false,
    }),
    rename: vi.fn(),
    connect: vi.fn(),
    leave: vi.fn(),
  })

  expect(screen.getByRole('status')).toBeTruthy()
})

it('shows the sites that mithril improves', () => {
  showMithril(menu, {
    state: createStateStore({
      panel: { mithril: { revision: 1, amount: 12 } },
      pending: false,
      pricesOpen: false,
      selectedTerrains: {},
    }),
    actions: {
      togglePrices: vi.fn(),
      selectTerrain: vi.fn(),
      purchase: vi.fn(),
      close: vi.fn(),
    },
  })

  expect(screen.getByText('12 Mithril')).toBeTruthy()
})

it('shows the spellbook', () => {
  const { state, actions } = createSpellbookSession(vi.fn())

  showSpellbook(menu, {
    state,
    actions,
    pictures: { icon: vi.fn(() => ''), findNative: vi.fn(() => null) },
  })

  expect(screen.getByRole('heading', { name: /^Spellbook/u })).toBeTruthy()
})

it('shows the progression choices', () => {
  const { state, actions } = createProgressionSession(vi.fn(), towerOf(), '5:9')

  showProgression(menu, {
    state,
    actions,
    describe: vi.fn(() => ({ name: '', effects: null })),
    paintIcon: vi.fn(),
  })

  expect(screen.getByRole('heading', { name: 'Emerald <Tower>' })).toBeTruthy()
})

it('shows the recruitment of every creature', () => {
  showRecruitmentBatch(menu, {
    state: createStateStore({ step: 'question', rows: [] }),
    sheet: menu,
    pictureOf: vi.fn(() => ''),
    confirm: vi.fn(),
    close: vi.fn(),
  })

  expect(screen.getAllByRole('button').length).toBeGreaterThan(0)
})

it('shows the recruitment hall', () => {
  const pikeman = {
    id: 1,
    level: 0,
    rank: 0,
    name: 'Pikeman',
    built: true,
    count: 5,
    cost: [60],
  }

  showRecruitmentHall(menu, {
    state: createStateStore({
      hall: {
        turn: true,
        resources: [500],
        armies: [{ slots: [null] }],
        buildings: [],
      },
      families: [{ level: 0, count: 5, variants: [pikeman] }],
      selectedId: pikeman.id,
      amount: 1,
      typed: null,
      pending: false,
    }),
    actions: {
      select: vi.fn(),
      press: vi.fn(),
      inspect: vi.fn(),
      changeAmount: vi.fn(),
      typeAmount: vi.fn(),
      leaveAmount: vi.fn(),
      purchase: vi.fn(),
      unlock: vi.fn(),
      recruitAll: vi.fn(),
      close: vi.fn(),
    },
    pricesOf: vi.fn(() => []),
    attachList: vi.fn(() => vi.fn()),
    attachPicture: vi.fn(() => vi.fn()),
  })

  expect(screen.getAllByText('Pikeman').length).toBeGreaterThan(0)
})
