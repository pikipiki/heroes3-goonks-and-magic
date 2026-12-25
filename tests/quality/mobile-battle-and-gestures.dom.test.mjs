import { screen, within } from 'storybook/test'
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import {
  setBattleLossEstimates,
  setBattleOneClick,
} from '../../web/battle-preferences.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { setMapTwoClicks } from '../../web/map-click-preferences.mjs'
import {
  changePageVisibility,
  changeStorageElsewhere,
  signalWindow,
} from './browser-signal-fixtures.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mjs'
import { openBattleSurface } from './mobile-battle-surface-fixtures.mjs'
import { sendState, setElementSize } from './mobile-fixtures.mjs'
import {
  editUnrelatedField,
  controlPointerCapture,
  touchGestures,
} from './mobile-user-fixtures.mjs'
import {
  closeGame,
  openGame,
  pressStaleButton,
} from './mobile-game-fixtures.mjs'

let env
let root
let navigation
let scene
let player

const battleViewButton = /^(?:Change battle view|Changer la vue du combat)$/u

const chosenTarget = (value) => within(navigation).getByDisplayValue(value)

const targetMenu = () => player.button(/^(?:Choose target|Choisir la cible)$/u)

beforeAll(async () => {
  ;({ env, root, navigation, scene, player } = await openGame())
  controlPointerCapture(scene, true)
})

beforeEach(() => {
  localeSession.language = 'fr'
})

afterAll(() => closeGame(env))

it('covers battle target picker, spells, inspection refresh, and siege', async () => {
  const battleState = buildRichBattleState()

  sendState(battleState, env)

  await player.press(battleViewButton)
  env.runFrame(80)

  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(95, 1, 0, 0, 0, 0)

  await player.press(battleViewButton)
  env.runFrame(100)

  await player.choose(navigation, 'Cibles')
  await player.user.click(targetMenu())
  await player.user.click(screen.getByRole('menuitem', { name: /Gobelin/u }))

  expect(chosenTarget('420,260')).toBeTruthy()

  await player.press(/^(?:Back|Retour)$/u)

  expect(root.dataset.targetPicker).toBeUndefined()

  await player.choose(navigation, 'Inspecter')
  sendState({ ...battleState, round: 3 }, env)
  await player.press(/^ArcherArcher.*Voir la fiche$/u)

  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(
    114,
    1,
    0,
    0,
    0,
    0,
  )

  await player.press('Fermer')

  sendState(
    buildRichBattleState({
      spellTargeting: true,
      selectedSpell: 'Soin',
      battleCells: [
        { hex: 10, x: 160, y: 260, spellTarget: true },
        { hex: 25, x: 420, y: 260, spellTarget: false },
      ],
    }),
    env,
  )

  expect(player.findButton(/Placer/u)).toBeNull()

  pressStaleButton(root, 'battle-action')
  pressStaleButton(root, 'wait')
  pressStaleButton(root, 'defend')
  pressStaleButton(root, 'battle-auto')
  pressStaleButton(root, 'battle-retreat')
  vi.advanceTimersByTime(300)

  sendState(
    buildRichBattleState({
      heroHasSpellbook: false,
      activeUnit: {
        ...buildRichBattleState().activeUnit,
        key: 'core:catapult',
      },
      siegeTargets: [{ x: 540, y: 200, name: 'Rempart', hex: 40 }],
    }),
    env,
  )
  pressStaleButton(root, 'battle-magic')
  pressStaleButton(root, 'cast-creature-ability')
  pressStaleButton(root, 'cast-hero-spell')
  pressStaleButton(root, '', { 'data-battle-target': '420,260' })
  await player.openMore(navigation)

  const actions = within(navigation)
    .getAllByRole('menuitem')
    .map((action) => action.textContent)

  expect(actions).toEqual(['Magie', 'Cibles', 'Attendre', 'Inspecter'])

  setBattleLossEstimates(true)
  changeStorageElsewhere('heroes-goonk.battle-loss-estimates')
  setBattleOneClick(false)
  setMapTwoClicks(false)
})

it.each([
  { language: 'fr', attack: 'Attaquer', empty: 'Aucune cible' },
  { language: 'en', attack: 'Attack', empty: 'No target' },
])(
  'clears the target after the last opposing stack leaves in $language',
  async ({ language, attack, empty }) => {
    localeSession.language = language
    sendState({ mode: 'map', turn: true }, env)

    const state = buildRichBattleState()
    const [ally, enemy] = state.battleUnits
    const command = env.runtime._vcmiMobileCommand

    const confirm = () =>
      within(navigation).getByRole('button', {
        name: new RegExp(`${attack} ·|${empty}`, 'u'),
      })

    sendState(
      {
        ...state,
        battleUnits: [ally, { ...enemy, damageMin: 3, damageMax: 3 }],
      },
      env,
    )
    await player.choose(navigation, /^(?:Cibles|Targets)$/u)

    expect(confirm().textContent).toContain(attack)
    expect(confirm().textContent).toContain('Gobelin × 15')
    expect(within(confirm()).getByText(/💥 3 💨 5/u)).toBeTruthy()

    sendState({ ...state, battleUnits: [ally] }, env)

    expect(confirm().textContent).toContain(empty)
    expect(confirm().disabled).toBe(true)
    expect(chosenTarget('')).toBeTruthy()
    expect(targetMenu().disabled).toBe(true)

    const pointer = env.runtime._vcmiMobilePointer

    pointer.mockClear()
    command.mockClear()
    await editUnrelatedField(player.user, navigation)
    await player.user.click(confirm())

    expect(confirm().textContent).toContain(empty)
    expect(pointer).not.toHaveBeenCalled()
    expect(command).not.toHaveBeenCalled()

    pressStaleButton(root, 'target-picker-confirm')

    expect(root.dataset.targetPicker).toBeUndefined()
    expect(pointer).not.toHaveBeenCalled()
    expect(command).not.toHaveBeenCalled()
  },
)

it.each([
  { language: 'fr', phase: 'À placer', target: 'Cibler' },
  { language: 'en', phase: 'To place', target: 'Target' },
])(
  'selects an allied unit from the tactics picker in $language',
  async ({ language, phase, target }) => {
    localeSession.language = language
    sendState({ mode: 'map', turn: true }, env)

    const state = buildRichBattleState({
      tacticsMode: true,
      canEndTactics: true,
    })
    const ally = state.activeUnit

    sendState(state, env)

    expect(
      within(root).getByRole('heading', { name: new RegExp(phase, 'u') }),
    ).toBeTruthy()

    const pointer = env.runtime._vcmiMobilePointer

    pointer.mockClear()
    await player.choose(navigation, /^(?:Troupes|Army)$/u)

    const confirmation = new RegExp(`${target} · 1\\. ${ally.name}`, 'u')

    expect(chosenTarget(`${ally.x},${ally.y}`)).toBeTruthy()

    await player.press(confirmation)

    expect(pointer.mock.calls).toEqual([
      [ally.x, ally.y, 0],
      [ally.x, ally.y, 1],
    ])
    expect(player.findButton(confirmation)).toBeNull()
  },
)

it('covers tactics targets, scene gestures, map pan, pinch zoom, overview, and wake events', async () => {
  vi.advanceTimersByTime(2100)

  const tacticsState = buildRichBattleState({
    tacticsMode: true,
    canEndTactics: true,
  })

  sendState(tacticsState, env)
  await player.choose(navigation, 'Troupes')
  await player.press(/^Cibler · 1\. Archer/u)
  pressStaleButton(root, '', { 'data-battle-target': '160,260' })

  setElementSize(root, 844, 390)
  setElementSize(scene, 600, 320, 48, 0)

  for (const observer of env.resizeObservers) observer()

  sendState(buildRichBattleState(), env)
  await player.press(battleViewButton)
  env.runFrame(200)

  const { _vcmiMobileCommand: command, _vcmiMobilePointer: pointer } =
    env.runtime
  const gestures = touchGestures(player.user, scene)

  await gestures.press(200, 200)
  await gestures.move(230, 210)
  await gestures.release(230, 210)
  await gestures.press(200, 200)
  gestures.cancel()
  await gestures.release(200, 200)

  await gestures.press(20, 60)
  await gestures.release(20, 60)

  sendState(
    {
      mode: 'map',
      turn: true,
      heroId: 1,
      heroName: 'Catherine',
      hasPath: true,
      mapOverview: {
        view: { x: 6, y: 6, w: 598, h: 550 },
        rect: { x: 610, y: 26, w: 144, h: 144 },
        width: 144,
        height: 144,
        level: 0,
      },
    },
    env,
  )
  env.runFrame(300)
  pointer.mockClear()
  command.mockClear()
  await gestures.press(200, 200)
  await gestures.move(240, 230)
  env.runFrame(316)
  await gestures.release(240, 230)

  expect(env.runtime._vcmiMobilePan).toHaveBeenCalled()

  await gestures.press(180, 180)
  await gestures.press(260, 180, 'TouchB')
  await gestures.move(320, 180, 'TouchB')
  await gestures.liftSecondFinger(320, 180)
  await gestures.release(180, 180)

  expect(pointer).not.toHaveBeenCalled()

  env.runFrame(332)

  await gestures.press(220, 220)
  vi.advanceTimersByTime(650)
  await gestures.release(220, 220)
  vi.advanceTimersByTime(1800)

  expect(pointer.mock.calls.map(([, , action]) => action)).toEqual([2, 3])
  expect(command).not.toHaveBeenCalled()

  sendState({ mode: 'town', turn: true, townName: 'Steadwick' }, env)
  vi.advanceTimersByTime(450)
  env.runFrame(400)

  const overview = screen.getByLabelText('Town overview')

  await touchGestures(player.user, overview).press(60, 60)

  sendState({ mode: 'dialog', dialogKind: 'other' }, env)

  signalWindow('orientationchange')
  signalWindow('blur')
  changePageVisibility(true)
  changePageVisibility(false)
  signalWindow('pageshow')
  vi.advanceTimersByTime(600)
})

it('keeps combat zoom on its camera control during a two-finger gesture', async () => {
  const battle = buildRichBattleState()
  const surface = openBattleSurface(env, root, 'landscape', battle)
  const { _vcmiMobileCommand: command, _vcmiMobilePointer: pointer } =
    env.runtime
  const capture = surface.setPointerCapture

  capture.mockClear()

  const gestures = touchGestures(player.user, surface)
  const first = await gestures.pressPair()

  expect(capture.mock.calls).toEqual([[first]])

  await gestures.move(430, 180, 'TouchB')
  await gestures.move(110, 180)
  await gestures.liftSecondFinger(430, 180)
  await gestures.release(110, 180)

  expect(root.dataset.battleCamera).toBe('whole')
  expect(pointer).not.toHaveBeenCalled()
  expect(command).not.toHaveBeenCalled()

  await player.press(battleViewButton)

  expect(root.dataset.battleCamera).toBe('close')
})

it('ignores a map pinch that is still held when a battle starts', async () => {
  sendState({ mode: 'map', turn: true }, env)
  env.runFrame(700)

  const gestures = touchGestures(player.user, scene)

  await gestures.pressPair()
  sendState(buildRichBattleState(), env)

  const { _vcmiMobilePointer: pointer, _vcmiMobilePan: pan } = env.runtime

  pointer.mockClear()
  pan.mockClear()
  await gestures.move(430, 180, 'TouchB')
  await gestures.liftSecondFinger(430, 180)
  await gestures.release(210, 180)

  expect(root.dataset.battleCamera).toBe('whole')
  expect(pointer).not.toHaveBeenCalled()
  expect(pan).not.toHaveBeenCalled()
})
