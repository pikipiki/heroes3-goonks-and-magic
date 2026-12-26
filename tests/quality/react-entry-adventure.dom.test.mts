import { render } from '@testing-library/react'
import { createElement } from 'react'
import { screen, userEvent } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  disposeMaterialRoot,
  showAdventureLoadingMessage,
  showCommanderTree,
  showTroopEquipmentCurrent,
  showBattleResult,
  showBuilderLauncher,
  showCampaignSetup,
  showCaveBuilderShell,
  showHostedJoinForm,
  showCreatureAdviceContent,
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

import type { CommanderTreeViewProps } from '../../src/components/hero/CommanderTreeView/CommanderTreeView.types'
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

it('mounts the adventure loading and the current equipment through their entries', () => {
  const view = {
    name: 'Archer',
    stats: 'ATK 4',
    emptyInstruction: 'No item equipped.',
    equippedObject: undefined,
  }
  const store = {
    getSnapshot: vi.fn().mockReturnValue(view),
    subscribe: vi.fn().mockReturnValue(vi.fn()),
  }

  showAdventureLoadingMessage(menu, { message: 'Loading the adventure' })

  expect(screen.getByText('Loading the adventure')).toBeTruthy()

  showTroopEquipmentCurrent(menu, { store })

  expect(screen.queryByText('Loading the adventure')).toBeNull()
  expect(screen.getByRole('heading', { name: 'Archer' })).toBeTruthy()
  expect(screen.getByText('No item equipped.')).toBeTruthy()
})

it('mounts the commander tree with or without a separate toolbar host', () => {
  const props: CommanderTreeViewProps = {
    toolbarHost: undefined,
    toolbar: {
      title: 'Specialization',
      filterLabel: 'Filter abilities',
      selected: 'all',
      summary: '0 learned',
      options: [{ value: 'all', label: 'All', artworkUrl: undefined }],
      onFilter: vi.fn(),
    },
    introduction: 'Choose a specialization',
    masteryTitle: 'Master skills',
    masteryOpen: false,
    skills: [],
    requirementsLabel: 'Master ranks required',
    abilities: [],
    expanded: [],
    onSelect: vi.fn(),
  }

  showCommanderTree(menu, props)

  expect(screen.getByText('Choose a specialization')).toBeTruthy()

  render(createElement('aside', { 'aria-label': 'Toolbar host' }))

  const toolbarHost = screen.getByRole('complementary', {
    name: 'Toolbar host',
  })

  showCommanderTree(menu, { ...props, toolbarHost })

  expect(
    screen.getByRole('combobox', { name: 'Filter abilities' }),
  ).toBeTruthy()

  disposeMaterialRoot(toolbarHost, false)
})
