import { mountMaterialFixture } from './native-material-fixtures.mts'
import { screen, waitFor } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import {
  disposeMaterialRoot,
  showBlacksmith,
  showCampaignCatalogue,
  showGameMenu,
  showHeroArmyDock,
  showHeroArmyPanel,
  showHillFort,
  showHome,
  showLaunchStatus,
  showLobby,
  showMageGuild,
  showMarket,
  showSavedGames,
  showSessionRecovery,
  showStorage,
  showTavern,
  showThievesGuild,
  showWeeklyRecruits,
  updateScreen,
} from '../../src/main.tsx'
import { orderCodes } from '../../generated/web/engine/order-codes.mjs'
import { createStateStore } from '../../generated/web/engine/state-store.mjs'
import { CLOSED_MENU } from '../../generated/web/game-menu-state.mjs'
import { EMPTY_CHOICE } from '../../generated/web/hill-fort-choice.mjs'
import { EMPTY_LOBBY } from '../../generated/web/lobby-locks.mjs'
import { createMarketSession } from '../../generated/web/market-actions.mjs'
import { createPictureLibrary } from '../../generated/web/picture-library.mjs'
import { failImage } from './browser-signal-fixtures.mts'
import { AVAILABLE_ARMY_DOCK } from './hero-army-dock-fixtures.mjs'
import type { StateSource } from '../../src/browser/engine/state-store.types.mjs'
import type { RecoveryInfo } from '../../src/browser/recovery-progress.mjs'
import type { PreviewState } from '../../src/browser/scenario-preview-source.types.mjs'

const menu = document.createElement('main')

const homeServices = {
  state: createStateStore({
    connecting: false,
    launch: { action: orderCodes.openNewGame, at: 0, failed: false },
    online: { device: false, hosted: false },
  }),
  send: vi.fn(),
  actions: { openHostedMatch: vi.fn(), restart: vi.fn() },
}

function idlePreview(): StateSource<PreviewState> {
  return createStateStore({ status: 'idle' })
}

afterEach(() => {
  disposeMaterialRoot(menu, false)
})

it('replaces the previous screen with the campaigns', () => {
  const state = createStateStore({ campaigns: [{ index: 4, name: 'Gelu' }] })
  const dock = { ...AVAILABLE_ARMY_DOCK, showEquipment: false, canSplit: false }
  const actions = {
    onEquipment: vi.fn(),
    onManage: vi.fn(),
    onInspect: vi.fn(),
    onToggleSplit: vi.fn(),
    onTypeSplit: vi.fn(),
    onStepSplit: vi.fn(),
  }
  const slots = [
    {
      slot: 0,
      slotLabel: '#1',
      accessibleLabel: 'Empty slot #1',
      emptyLabel: 'Empty',
      selected: false,
      target: false,
      unit: null,
      paintCanvas: vi.fn(),
    },
  ]
  const armyPanel = {
    slots,
    upgradeLabel: 'Upgrade all',
    upgradeDisabled: true,
  }

  document.body.replaceChildren(menu)
  mountMaterialFixture(menu, '<button>Load game</button>')
  showHeroArmyDock(menu, { state: createStateStore(dock), actions })

  expect(screen.queryByRole('button', { name: 'Load game' })).toBeNull()
  expect(screen.getByRole('checkbox', { name: dock.labels.split })).toBeTruthy()

  showHeroArmyPanel(menu, {
    state: createStateStore(armyPanel),
    onUpgradeAll: vi.fn(),
  })

  expect(screen.queryByRole('checkbox', { name: dock.labels.split })).toBeNull()
  expect(screen.getByRole('button', { name: 'Empty slot #1' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Upgrade all' })).toBeTruthy()

  showCampaignCatalogue(menu, { state, send: vi.fn() })

  expect(screen.queryByRole('button', { name: 'Empty slot #1' })).toBeNull()
  expect(screen.queryByRole('button', { name: 'Upgrade all' })).toBeNull()
  expect(screen.getByRole('button', { name: 'Gelu' })).toBeTruthy()
})

it('shows the home menu and the launch status', () => {
  document.body.replaceChildren(menu)

  showHome(menu, homeServices)

  expect(screen.getAllByRole('button')).toHaveLength(3)

  showLaunchStatus(menu, homeServices)

  expect(screen.queryByRole('button')).toBeNull()
  expect(screen.getByRole('progressbar')).toBeTruthy()
})

it('shows the saved games', () => {
  document.body.replaceChildren(menu)

  showSavedGames(menu, {
    root: document.body,
    state: createStateStore({ saves: {}, requestedIndex: null }),
    send: vi.fn(),
    actions: { choose: vi.fn(), deleteAutosave: vi.fn() },
  })

  expect(screen.getByRole('heading', { level: 1 })).toBeTruthy()
})

it('shows the lobby', () => {
  document.body.replaceChildren(menu)

  showLobby(menu, {
    root: document.body,
    state: createStateStore(EMPTY_LOBBY),
    library: createPictureLibrary(async () => true),
    previews: idlePreview,
    send: vi.fn(),
    actions: {
      chooseScenario: vi.fn(),
      chooseTown: vi.fn(),
      chooseDifficulty: vi.fn(),
      choosePlayerTown: vi.fn(),
      choosePlayerIncome: vi.fn(),
      chooseRule: vi.fn(),
      generateMap: vi.fn(),
    },
  })

  expect(screen.getByRole('heading', { level: 1 })).toBeTruthy()
})

it('shows the menu of the game', () => {
  document.body.replaceChildren(menu)

  showGameMenu(menu, {
    root: document.body,
    state: createStateStore({ ...CLOSED_MENU, open: true }),
    hostname: 'goonk.example',
    pictures: {
      mapMovement: '',
      enemyMovement: '',
      battleMovement: '',
      spellSelection: '',
    },
    actions: {
      show: vi.fn(),
      back: vi.fn(),
      close: vi.fn(),
      save: vi.fn(),
      leaveGame: vi.fn(),
      useCheat: vi.fn(),
      toggleSound: vi.fn(),
      toggleAlerts: vi.fn(),
      changeMovement: vi.fn(),
      changePreferences: vi.fn(),
      changeLanguage: vi.fn(),
      manageStorage: vi.fn(),
      mountHostedMatch: vi.fn(),
    },
  })

  expect(screen.getByRole('dialog')).toBeTruthy()
})

it('shows the mage guild without its missing picture', async () => {
  document.body.replaceChildren(menu)

  showMageGuild(menu, {
    state: createStateStore({
      guild: { town: 1, levels: 1, built: 1 },
      level: 1,
      spellId: null,
      classic: false,
    }),
    send: vi.fn(),
    actions: {
      chooseLevel: vi.fn(),
      chooseSpell: vi.fn(),
      press: vi.fn(),
      toggleView: vi.fn(),
    },
    pictures: { building: vi.fn(() => './guild.png'), spell: vi.fn(() => '') },
    attachScene: vi.fn(() => vi.fn()),
  })

  expect(screen.getByRole('combobox')).toBeTruthy()

  failImage(screen.getByAltText(''))

  await waitFor(() => expect(screen.queryByAltText('')).toBeNull())
})

it('shows the market', () => {
  const { state, actions, sections } = createMarketSession(vi.fn())

  document.body.replaceChildren(menu)

  showMarket(menu, {
    state,
    send: vi.fn(),
    actions,
    sections,
    pictureOf: vi.fn(() => ''),
    showClassic: vi.fn(),
  })

  expect(screen.getByRole('spinbutton')).toBeTruthy()
})

it('shows the thieves guild', () => {
  document.body.replaceChildren(menu)

  showThievesGuild(menu, {
    state: createStateStore({
      guild: {},
      view: 'rankings',
      color: null,
      comparison: null,
    }),
    send: vi.fn(),
    actions: { chooseView: vi.fn(), inspect: vi.fn(), compare: vi.fn() },
    drawRadar: vi.fn(() => vi.fn()),
  })

  expect(screen.getAllByRole('tab')).toHaveLength(3)
})

it('shows the forge', () => {
  document.body.replaceChildren(menu)

  showBlacksmith(menu, {
    state: createStateStore({ unit: { name: 'Ballista' }, canBuy: true }),
    send: vi.fn(),
  })

  expect(screen.getByRole('button', { name: 'Buy Ballista' })).toBeTruthy()
})

it('shows the tavern', () => {
  document.body.replaceChildren(menu)

  showTavern(menu, {
    state: createStateStore({ tavern: { cost: 2500, canRecruit: true } }),
    send: vi.fn(),
    pressScene: vi.fn(),
  })

  expect(screen.getByRole('heading', { name: 'Tavern' })).toBeTruthy()
})

it('shows the hill fort', () => {
  const hillFort = { hash: 41, armyId: 5, title: 'Hill Fort', units: [] }

  document.body.replaceChildren(menu)

  showHillFort(menu, {
    state: createStateStore({
      ...EMPTY_CHOICE,
      fort: { windowToken: 7, hillFort },
    }),
    actions: {
      toggleTroop: vi.fn(),
      toggleAll: vi.fn(),
      upgrade: vi.fn(),
      cancel: vi.fn(),
      close: vi.fn(),
    },
    pricesOf: vi.fn(),
  })

  expect(screen.getByRole('heading', { name: 'Hill Fort' })).toBeTruthy()
})

it('shows the weekly recruits', () => {
  document.body.replaceChildren(menu)

  showWeeklyRecruits(menu, {
    state: createStateStore({ recruits: {}, daysLeft: 3, townId: undefined }),
    chooseTown: vi.fn(),
  })

  expect(screen.getByRole('status')).toBeTruthy()
})

it('shows the storage page', () => {
  document.body.replaceChildren(menu)

  showStorage(menu, {
    state: createStateStore({
      measure: null,
      step: 'waiting',
      canClear: false,
      cancelled: false,
      notice: { kind: 'none' },
    }),
    actions: { requestClear: vi.fn(), cancel: vi.fn(), clear: vi.fn() },
    hostname: 'goonk.example',
  })

  expect(screen.getByText('goonk.example')).toBeTruthy()
})

it('shows a step of the recovery before the next instruction', () => {
  const searching: RecoveryInfo = {
    phase: 'opening',
    error: undefined,
    save: undefined,
    scenario: undefined,
    busy: true,
    canDismiss: true,
    requiresReload: false,
  }
  const state = createStateStore(searching)

  document.body.replaceChildren(menu)

  showSessionRecovery(menu, {
    state,
    titleId: 'recovery-title',
    dismiss: vi.fn(),
  })
  updateScreen(() =>
    state.publish({ ...searching, phase: 'ready', scenario: 'Arrogance' }),
  )

  expect(screen.getByRole('status').textContent).toBe('Arrogance')
})
