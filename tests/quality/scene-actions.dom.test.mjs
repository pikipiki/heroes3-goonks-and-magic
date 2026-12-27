import { afterAll, expect, test, vi } from 'vitest'
import { battleCapabilities } from '../../web/battle-phase.mjs'
import { wordingFor } from '../../web/scene-action.mjs'
import { sceneActionNodes } from '../../web/scene-actions.mjs'

vi.hoisted(() => {
  class NavigationFixtureImage {
    decode() {
      return Promise.resolve()
    }
  }

  vi.stubGlobal('Image', NavigationFixtureImage)
})

afterAll(() => {
  vi.unstubAllGlobals()
})

const point = { x: 100, y: 100 }
const manual = { canAct: true, manualControl: true, round: 1 }

function buttonsOf(state, options = {}, language = 'en') {
  const buttons = sceneActionNodes(
    {
      state,
      capabilities: battleCapabilities(state),
      selectedPoint: null,
      spellPending: false,
      wording: wordingFor(language === 'fr'),
      onlineLobby: { active: false, classic: false },
      classicMarket: false,
      classicExchange: false,
      classicDialog: false,
      ...options,
    },
    language,
  )

  return buttons.map((button) =>
    [
      button.dataset.ui,
      button.textContent.trim(),
      button.disabled ? 'off' : 'on',
    ].join('|'),
  )
}

test('offers the map orders that the hero can follow', () => {
  expect(buttonsOf({ mode: 'map' })).toEqual([
    'move|➤Move|off',
    'heroes|Troops|off',
    'towns|Towns|on',
    'endturn|☀End turn|off',
  ])
  expect(
    buttonsOf(
      {
        mode: 'map',
        turn: true,
        hasPath: true,
        heroName: 'Orrin',
        exchangePartners: [{}],
      },
      {},
      'fr',
    ).slice(1),
  ).toEqual([
    'move|➤Marcher|on',
    'heroes|Troupes|on',
    'towns|Villes|on',
    'hero-exchange|⇄ Échanger|on',
    'endturn|☀Fin tour|on',
  ])
})

test('keeps the confirmation, return and zoom controls for a generic screen', () => {
  expect(buttonsOf({ mode: 'custom-dialog' })).toEqual([
    'accept|✓ Confirm|on',
    'back|↩ Back|on',
    'zoom-in|＋ Zoom|on',
    'zoom-out|− Zoom|on',
  ])
})

test('shows the heroes before the map orders', () => {
  const host = document.createElement('div')
  const heroes = [{ id: 1, name: 'Orrin', movement: 100, movementLimit: 1500 }]
  const view = {
    state: { mode: 'map', heroes },
    wording: wordingFor(false),
    onlineLobby: { active: false, classic: false },
  }

  host.append(...sceneActionNodes(view, 'en'))

  expect(host.firstElementChild.textContent).toContain('Orrin')
  expect(
    sceneActionNodes(
      { ...view, state: { ...view.state, dialogKind: 'blacksmith' } },
      'en',
    ),
  ).toEqual([])
})

test('lists the town places and the workshop of the town', () => {
  const town = buttonsOf({
    mode: 'town',
    townCommanderRecruitment: true,
    buildings: [{ built: true, key: 'core:blacksmith' }],
    townWarMachine: { key: 'core:ballista', name: 'Ballista <b>' },
  })

  expect(town).toEqual([
    'town-fort|Recruitment hall|on',
    'army|Armies|on',
    'build|Build|on',
    'recruit-heroes|Recruit heroes|on',
    'town-guild|Mage guild|on',
    'town-market|Marketplace|on',
    'hire-commander|Hire a commander|on',
    'town-blacksmith|Ballista <b>|on',
    'back|Back|on',
  ])
  expect(buttonsOf({ mode: 'town' }).slice(-3)).toEqual([
    'town-market|Marketplace|on',
    'town-blacksmith|War machine|off',
    'back|Back|on',
  ])
})

test('separates the tactics phase from the battle orders', () => {
  const tactics = {
    ...manual,
    mode: 'battle',
    tacticsMode: true,
    canEndTactics: true,
  }

  expect(buttonsOf(tactics)).toEqual([
    'target|✓ Place|off',
    'end-tactics|⚔ Fight|on',
    'tactic-units|Army|on',
    'next-tactics|Next|on',
  ])
  expect(buttonsOf(tactics, { selectedPoint: point })[0]).toBe(
    'target|✓ Place|on',
  )
})

test('enables only the battle orders that the engine accepts', () => {
  const battle = {
    ...manual,
    mode: 'battle',
    heroHasSpellbook: true,
    battleCells: [{ ...point, hex: 20, actionLabel: 'Attack' }],
  }

  expect(buttonsOf(battle, { selectedPoint: point })).toEqual([
    'battle-action|Attack|on',
    'battle-magic|Magic|on',
    'targets|Targets|on',
    'wait|Wait|on',
    'defend|⛨ Defend|on',
    'battle-inspect|Inspect|on',
  ])
  expect(
    buttonsOf({ ...battle, canWait: false }, { spellPending: true }),
  ).toEqual([
    'battle-action|Move|off',
    'battle-magic|Magic|off',
    'targets|Targets|off',
    'wait|Already waited|off',
    'defend|⛨ Defend|off',
    'battle-inspect|Inspect|on',
  ])
  expect(buttonsOf({ ...battle, heroCanCast: false })[1]).toBe(
    'battle-magic|Magic|off',
  )
  expect(
    buttonsOf({ ...battle, canAct: false, spellTargeting: true }).slice(0, 2),
  ).toEqual(['battle-action|Cancel spell|on', 'battle-magic|Magic|on'])
})

test('follows the online room from its creation to its start', () => {
  const lobby = { mode: 'online-lobby' }

  expect(buttonsOf({ ...lobby, onlineCanCreate: true })).toEqual([
    'online-create|Create game|on',
    'back|↩ Back|on',
  ])
  expect(buttonsOf({ ...lobby, onlineInvitation: 'Ann & Bob' })).toEqual([
    'online-invitation|Invitation from Ann & Bob|on',
    'back|↩ Back|on',
  ])
  expect(buttonsOf({ ...lobby, onlineMatch: true })).toEqual(['back|↩ Back|on'])

  const host = { ...lobby, onlineMatch: true, onlineHost: true }

  expect(buttonsOf(host)).toEqual([
    'online-scenario|Choose a scenario|off',
    'online-timer|Turn timer · off|off',
    'begin|Start game|off',
    'back|↩ Back|on',
  ])
  expect(
    buttonsOf({
      ...host,
      onlineTurnMinutes: 5,
      onlineRoomLimit: 2,
      selectedMap: 'Arrogance',
    }).slice(0, 3),
  ).toEqual([
    'online-scenario|Choose a scenario|on',
    'online-timer|Turn timer · 5 min|on',
    'begin|Start game|on',
  ])

  const saved = { ...host, onlineLoading: true, selectedMap: 'Arrogance' }

  expect(buttonsOf(saved)).toEqual(['begin|Resume game|off', 'back|↩ Back|on'])
  expect(
    buttonsOf({ ...saved, onlineSaveAvailable: true, onlineCanResume: true }),
  ).toEqual([
    'online-save|Last online save|on',
    'begin|Resume game|on',
    'back|↩ Back|on',
  ])
})

test('returns to the mobile view from an original online screen', () => {
  const lobby = { mode: 'online-lobby' }

  expect(
    buttonsOf(lobby, { onlineLobby: { active: true, classic: true } }),
  ).toEqual(['online-mobile|Mobile view|on'])
  expect(
    buttonsOf(
      { ...lobby, dialogKind: 'blacksmith' },
      { onlineLobby: { active: true, classic: true } },
    ),
  ).toEqual(['online-mobile|Mobile view|on'])
  expect(buttonsOf(lobby).map((text) => text.split('|')[0])).toEqual([
    'accept',
    'back',
    'zoom-in',
    'zoom-out',
  ])
})

test('keeps the original market and exchange screens usable', () => {
  expect(buttonsOf({ mode: 'market' })).toEqual([])
  expect(buttonsOf({ mode: 'market' }, { classicMarket: true })).toEqual([
    'market-mobile|Mobile view|on',
    'market-back|↩ Back|on',
  ])
  expect(buttonsOf({ mode: 'hero-exchange' })).toEqual([])
  expect(
    buttonsOf({ mode: 'hero-exchange' }, { classicExchange: true }),
  ).toEqual([
    'exchange-mobile|Mobile view|on',
    'exchange-close|Close exchange|on',
    'zoom-in|＋ Zoom|on',
    'zoom-out|− Zoom|on',
  ])
})

test('confirms a recruitment only when creatures are chosen', () => {
  const recruit = { mode: 'recruit', turn: true }

  expect(buttonsOf(recruit)).toEqual([
    'confirm-recruit|Recruit|off',
    'max-recruit|All|off',
    'cancel-recruit|Back|on',
  ])
  expect(
    buttonsOf({ ...recruit, recruitAmount: 2, recruitMaximum: 5 }),
  ).toEqual([
    'confirm-recruit|Recruit|on',
    'max-recruit|All|on',
    'cancel-recruit|Back|on',
  ])
})

test.each([
  ['tavern', false, []],
  ['fort', false, ['back|Back to castle|on']],
  ['commander', false, ['presentation-back|↩ Back|on']],
  [
    'commander',
    true,
    ['presentation-back|↩ Back|on', 'commander-mobile|Mobile view|on'],
  ],
  [
    'commander-level-up',
    false,
    ['accept|✓ Confirm skill|on', 'zoom-in|＋ Zoom|on', 'zoom-out|− Zoom|on'],
  ],
  ['thieves-guild', false, []],
  [
    'question',
    false,
    [
      'accept|✓ Confirm|on',
      'back|↩ Back|on',
      'zoom-in|＋ Zoom|on',
      'zoom-out|− Zoom|on',
    ],
  ],
])('answers the %s dialog', (dialogKind, classicDialog, expected) => {
  expect(buttonsOf({ mode: 'dialog', dialogKind }, { classicDialog })).toEqual(
    expected,
  )
})

test.each(['hero', 'fort', 'creature', 'menu', 'lobby', 'campaign'])(
  'leaves the %s screen to its own controls',
  (mode) => {
    expect(buttonsOf({ mode })).toEqual([])
  },
)

test('leaves a finished battle and a mobile dialog without orders', () => {
  expect(
    buttonsOf({ mode: 'map', dialogKind: 'battle-result', battleResult: {} }),
  ).toEqual([])
  expect(buttonsOf({ mode: 'dialog', dialogPresentation: {} })).toEqual([])
})
