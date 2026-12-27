import { screen, userEvent } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  disposeMaterialRoot,
  showArmyUpgradePage,
  showBattleResult,
  showBuilderLauncher,
  showCampaignSetup,
  showCaveBuilderShell,
  showHostedJoinForm,
  showHostedMapLoadingNotice,
  showHostedMapRow,
  showHostedSavedSeatLabel,
  showScenarioPickerEmptyNotice,
  showCreatureAdviceContent,
  showCreatureRankDetails,
  showCreatureRankPreview,
  showGameCalendarLabels,
  showMithril,
  showOnlineLogin,
  showProgression,
  showRecruitmentBatch,
  showRecruitmentHall,
  showSpellbook,
} from '../../src/main.tsx'
import { createHostedJoinFixture } from '../../src/components/online/HostedJoinForm/HostedJoinForm.fixture'
import { createStateStore } from '../../generated/web/engine/state-store.mjs'
import { createProgressionSession } from '../../generated/web/progression-session.mjs'
import { createSpellbookSession } from '../../generated/web/spellbook-session.mjs'
import { towerOf } from './progression-fixtures.mts'

import type { CreatureRankControls } from '../../src/containers/creature/CreatureRankPreviewContainer/CreatureRankPreviewContainer.types'

const menu = document.createElement('main')

beforeEach(() => {
  document.body.replaceChildren(menu)
})

afterEach(() => {
  disposeMaterialRoot(menu, false)
})

it('mounts the creature advice content through the shared runtime', () => {
  showCreatureAdviceContent(menu, {
    unit: { name: 'Angel', count: 4 },
    advice: { verdict: 'recommended', headline: 'Stronger' },
    language: 'en',
  })

  expect(screen.getByRole('heading', { name: 'Angel × 4' })).toBeTruthy()
})

it('mounts the calendar labels through the shared runtime', () => {
  showGameCalendarLabels(menu, {
    compactDate: '1D 2W 1M',
    label: 'Recruits',
    daysLabel: '7d',
  })

  expect(screen.getByText('1D 2W 1M')).toBeTruthy()
  expect(screen.getByText('7d')).toBeTruthy()
})

it('mounts the rank comparison through the shared runtime', () => {
  showCreatureRankDetails(menu, {
    label: 'Rank attributes',
    rows: [],
    bonuses: {
      label: 'Changed abilities',
      changes: [{ label: '▲ Fearless', tone: 'success' }],
    },
  })

  expect(screen.getByLabelText('Rank attributes')).toBeTruthy()
  expect(screen.getByText('▲ Fearless')).toBeTruthy()
})

it('mounts the rank controls through the shared runtime', () => {
  const initialControls: CreatureRankControls = {
    rank: 2,
    caption: 'Preview at rank 2',
    selectedView: 'detail',
  }
  const source = createStateStore(initialControls)

  showCreatureRankPreview(menu, {
    source,
    integrated: false,
    maximumRank: 10,
    sliderLabel: 'Rank to preview',
    tabsLabel: 'Rank gains view',
    detailLabel: 'Details',
    radarLabel: '5 attributes',
    attachView: vi.fn(),
    onRankChange: vi.fn(),
    onSelect: vi.fn(),
  })

  expect(screen.getByRole('slider', { name: 'Rank to preview' })).toBeTruthy()
  expect(screen.getByRole('tab', { name: 'Details' })).toBeTruthy()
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

it('mounts the hosted join form through the shared runtime', () => {
  const services = createHostedJoinFixture(
    'en',
    { kind: 'invite', pending: false },
    vi.fn().mockResolvedValue(undefined),
  )

  showHostedJoinForm(menu, services)

  expect(screen.getByRole('textbox', { name: 'Invitation code' })).toBeTruthy()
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
      hall: { turn: true, resources: [500], armies: [{ slots: [null] }] },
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

function readStatus(message: string): string {
  return message
}

it('mounts the Builder launcher and the shell through the React entry', async () => {
  const user = userEvent.setup()
  const open = vi.fn()
  const close = vi.fn()
  const state = createStateStore({
    status: 'Choose an offer',
    canConfirm: false,
    offers: { intro: [], buildings: [], actions: [] },
    selectedIndex: undefined,
  })

  showBuilderLauncher(menu, open)
  await user.click(screen.getByRole('button', { name: 'Builder' }))

  expect(open).toHaveBeenCalledOnce()

  showCaveBuilderShell(menu, {
    state,
    translateStatus: readStatus,
    onChoose: vi.fn(),
    onClose: close,
    onConfirm: vi.fn(),
  })
  await user.click(screen.getByRole('button', { name: 'Close' }))

  expect(close).toHaveBeenCalledOnce()
  expect(screen.getByText('Choose an offer')).toBeTruthy()
})

it('mounts the hosted map and saved-game presentations through their entries', () => {
  showScenarioPickerEmptyNotice(menu, {
    message: 'No maps match your filters.',
  })

  expect(screen.getByText('No maps match your filters.')).toBeTruthy()

  showHostedMapLoadingNotice(menu, {
    message: 'Loading more maps…',
    loading: true,
  })

  expect(screen.getByRole('status').textContent).toBe('Loading more maps…')
  expect(screen.queryByText('No maps match your filters.')).toBeNull()

  showHostedMapRow(menu, {
    mapName: 'Harmondale',
    metadataLabel: 'Four players',
    selected: true,
  })

  expect(screen.getByText('Harmondale')).toBeTruthy()
  expect(screen.getByText('Four players')).toBeTruthy()
  expect(screen.queryByRole('status')).toBeNull()

  showHostedSavedSeatLabel(menu, {
    gameName: 'Our adventure',
    referenceLabel: '#246810',
    presenceLabel: 'Your turn',
  })

  expect(screen.getByText('Our adventure')).toBeTruthy()
  expect(screen.getByText('#246810')).toBeTruthy()
  expect(screen.getByText('Your turn')).toBeTruthy()
})
