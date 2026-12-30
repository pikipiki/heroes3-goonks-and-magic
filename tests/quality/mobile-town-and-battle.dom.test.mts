import { screen, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { sendState } from './mobile-fixtures.mts'
import { marketFrame } from './market-fixtures.mts'
import {
  closeGame,
  openGame,
  pressStaleButton,
} from './mobile-game-fixtures.mts'

let env: Awaited<ReturnType<typeof openGame>>['env']
let root: Awaited<ReturnType<typeof openGame>>['root']
let navigation: Awaited<ReturnType<typeof openGame>>['navigation']
let player: Awaited<ReturnType<typeof openGame>>['player']

const act = (name: string | RegExp): Promise<void> =>
  player.choose(navigation, name)

const team = (): HTMLElement =>
  screen.getByRole('group', { name: 'Commandes de l’équipe' })

const autocombat = (): ReturnType<typeof player.button> =>
  player.button(/ l’autocombat$/u)

const confirmation = (): HTMLButtonElement =>
  within(navigation).getByRole('button', { name: /^(?:Attaquer|Lancer) · / })

beforeAll(async (): Promise<void> => {
  ;({ env, root, navigation, player } = await openGame({ wide: true }))
})

afterAll((): void => closeGame(env))

it('opens town services for the buildings confirmed by the engine', async (): Promise<void> => {
  sendState(
    {
      mode: 'town',
      turn: true,
      townName: 'Steadwick',
      townFaction: 'core:castle',
      armyTownId: 1,
      buildings: [
        { id: 1, key: 'core:tavern', name: 'Taverne', built: true },
        { id: 2, key: 'core:mageGuild1', name: 'Guilde 1', built: true },
        { id: 3, key: 'core:marketplace', name: 'Marché', built: false },
        { id: 4, key: 'core:blacksmith', name: 'Forge', built: true },
        { id: 5, key: 'core:mageGuild2', name: 'Guilde 2', built: true },
        { id: 6, key: 'core:mageGuild3', name: 'Guilde 3', built: false },
      ],
      townWarMachine: { name: 'Baliste' },
      recruits: [{ level: 1, id: 1, name: 'Piquier' }],
    },
    env,
  )
  vi.advanceTimersByTime(400)
  env.runFrame(450)
  env.runFrame(470)

  await act('Recrutement')
  await act('Guilde des mages')
  await act('Marché')
  await act('Recruter des héros')
  await act('Baliste')

  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(54, 0, 0, 0, 0, 0)
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(39, 1, 0, 0, 0, 0)
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(39, 4, 0, 0, 0, 0)
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(39, 5, 0, 0, 0, 0)

  for (const unavailableBuilding of [2, 3, 6]) {
    expect(env.runtime._vcmiMobileCommand).not.toHaveBeenCalledWith(
      39,
      unavailableBuilding,
      0,
      0,
      0,
      0,
    )
  }
})

it('handles recruitment, online lobby and dialog controls', async (): Promise<void> => {
  sendState(
    {
      mode: 'recruit',
      turn: true,
      recruitAmount: 3,
      recruitMaximum: 10,
      recruitUnit: {
        id: 1,
        name: 'Piquier',
        description: 'Infanterie de base.',
      },
    },
    env,
  )

  const numberInput = within(root).getByRole<HTMLInputElement>('spinbutton', {
    name: 'Quantité à recruter',
  })
  const actions = within(navigation).getAllByRole('button')

  expect(actions.map((action): string | null => action.textContent)).toEqual([
    'Recruter',
    'Tout',
    'Retour',
  ])
  expect(numberInput.value).toBe('3')

  await player.user.clear(numberInput)
  await player.user.type(numberInput, '5')

  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(31, 5, 0, 0, 0, 0)

  await act('Recruter')

  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(32, 0, 0, 0, 0, 0)

  await act('Tout')
  await act('Retour')

  sendState({ mode: 'town', turn: true, townName: 'Steadwick' }, env)

  expect(numberInput.isConnected).toBe(false)

  sendState({
    mode: 'online-lobby',
    onlineCanCreate: true,
    onlineInvitation: 'Bob',
  })
  await act('Créer une partie')
  await act('Invitation de Bob')

  sendState({
    mode: 'online-lobby',
    onlineMatch: true,
    onlineHost: true,
    onlineRoomLimit: true,
    selectedMap: 'Duel',
    onlineTurnMinutes: 1,
  })
  await act(/^Chrono/u)

  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(79, 2, 0, 0, 0, 0)

  sendState(marketFrame(), env)
  pressStaleButton(root, 'market-back')

  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(74, 0, 0, 0, 0, 0)

  sendState({ mode: 'dialog', dialogKind: 'commander-level-up' }, env)
  await act(/Valider la compétence/u)
})

const sampleAlly = {
  stackId: 1,
  id: 1,
  name: 'Archer',
  count: 12,
  enemy: false,
  x: 160,
  y: 260,
  attack: 6,
  defense: 3,
  damageMin: 2,
  damageMax: 3,
  speed: 4,
  currentHealth: 10,
  maximumHealth: 10,
  shooter: true,
  spellEffects: [{ name: 'Hâte', turns: 2 }],
}

const sampleEnemy = {
  stackId: 2,
  id: 2,
  name: 'Gobelin',
  count: 20,
  enemy: true,
  x: 620,
  y: 260,
  attack: 4,
  defense: 2,
  damageMin: 1,
  damageMax: 2,
  speed: 5,
  currentHealth: 5,
  maximumHealth: 5,
  canShootAt: true,
  canMeleeAt: false,
}

const sampleBattleState = {
  mode: 'battle',
  turn: true,
  round: 1,
  canAct: true,
  canWait: true,
  canRetreat: true,
  heroHasSpellbook: true,
  heroCanCast: true,
  activeStack: 1,
  activeUnit: sampleAlly,
  battleUnits: [sampleAlly, sampleEnemy],
  battleCells: [
    { hex: 20, x: 248, y: 260, reachable: true, actionLabel: 'Move' },
    { hex: 25, x: 620, y: 260, reachable: false, actionLabel: 'Shoot' },
  ],
}

it('handles battle tactics, combat panel, target picker, inspection and stances', async (): Promise<void> => {
  sendState(
    { ...sampleBattleState, tacticsMode: true, canEndTactics: true },
    env,
  )
  await act('Suivante')
  await act(/Combattre/u)

  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(35, 0, 0, 0, 0, 0)

  sendState(sampleBattleState, env)

  expect(within(root).getByRole('heading', { name: 'Archer' })).toBeTruthy()

  await act('Cibles')

  expect(root.dataset.targetPicker).toBe('true')

  await player.press('Allies')
  await player.press('Enemies')
  await player.user.click(confirmation())

  await act('Inspecter')

  expect(root.dataset.sheet).toBe('battle-inspection')

  await player.press('Fermer')

  await act('Magie')

  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(14, 0, 0, 0, 0, 0)

  await act('Attendre')

  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(12, 1, 1, 0, 0, 0)

  await act(/Défendre/u)

  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(13, 1, 1, 0, 0, 0)

  await player.user.click(autocombat())
  await player.press('Changer la vue du combat')

  sendState({
    ...sampleBattleState,
    spellTargeting: true,
    selectedSpell: 'Éclair',
    battleCells: [{ hex: 25, x: 620, y: 260, spellTarget: true }],
  })
  await act('Magie')
  await player.choose(team(), 'Retraite')
})

it('waits for spell cancellation and native readiness before switching to autocombat', async (): Promise<void> => {
  sendState({ mode: 'map', turn: false }, env)

  const command = env.runtime._vcmiMobileCommand
  const manualBattle = { ...sampleBattleState, autoCombat: false }
  const spellBattle = { ...manualBattle, spellTargeting: true }

  sendState(spellBattle, env)
  command.mockClear()

  await player.user.click(autocombat())

  expect(command.mock.calls).toEqual([[14, 2, 0, 0, 0, 0]])
  expect(autocombat().disabled).toBe(true)
  expect(autocombat().getAttribute('aria-busy')).toBe('true')

  sendState({ ...spellBattle, canAutoCombat: true }, env)
  sendState(manualBattle, env)

  expect(command).toHaveBeenCalledTimes(1)

  const readyBattle = { ...manualBattle, canAutoCombat: true }

  sendState(readyBattle, env)

  expect(command.mock.calls).toEqual([
    [14, 2, 0, 0, 0, 0],
    [44, 1, 0, 0, 0, 0],
  ])

  sendState({ ...readyBattle, autoCombat: true }, env)

  const autoButton = autocombat()

  expect(autoButton.getAttribute('aria-busy')).toBe('false')
  expect(autoButton.getAttribute('aria-pressed')).toBe('true')

  await player.user.click(autoButton)

  expect(command).toHaveBeenLastCalledWith(44, 0, 0, 0, 0, 0)

  sendState(readyBattle, env)
})

it('blocks an invalid spell selection and confirms a legal target without duplicating the command', async (): Promise<void> => {
  vi.advanceTimersByTime(600)
  sendState({ mode: 'map', turn: true }, env)

  const command = env.runtime._vcmiMobileCommand
  const unavailable = {
    ...sampleBattleState,
    spellTargeting: true,
    selectedSpell: 'Projectile magique',
    battleCells: [
      { hex: 12, x: sampleAlly.x, y: sampleAlly.y, spellTarget: false },
      { hex: 25, x: sampleEnemy.x, y: sampleEnemy.y, spellTarget: false },
    ],
  }

  sendState(unavailable, env)
  await act('Cibles')

  expect(confirmation().disabled).toBe(true)

  command.mockClear()
  await player.user.click(confirmation())

  expect(command).not.toHaveBeenCalled()
  expect(root.dataset.targetPicker).toBe('true')

  sendState(
    {
      ...unavailable,
      battleCells: [
        unavailable.battleCells[0],
        { ...unavailable.battleCells[1], spellTarget: true },
      ],
    },
    env,
  )

  expect(confirmation().disabled).toBe(true)

  await player.press('Choisir la cible')
  await player.user.click(screen.getByRole('menuitem', { name: /Gobelin/u }))

  expect(confirmation().disabled).toBe(false)
  expect(within(navigation).getByDisplayValue('620,260')).toBeTruthy()

  const legalConfirmation = confirmation()

  await player.user.dblClick(legalConfirmation)

  expect(command).toHaveBeenCalledExactlyOnceWith(14, 3, 25, 0, 0, 0)
  expect(root.dataset.targetPicker).toBeUndefined()
})

it('discards a queued stance when a spell cancellation crosses a round boundary', async (): Promise<void> => {
  const manualBattle = { ...sampleBattleState, round: 3 }

  sendState({ ...manualBattle, spellTargeting: true }, env)

  const command = env.runtime._vcmiMobileCommand

  command.mockClear()

  await act(/Défendre/u)

  expect(command.mock.calls).toEqual([[14, 2, 0, 0, 0, 0]])
  expect(
    within(navigation).getByRole<HTMLButtonElement>('button', {
      name: /Défendre/u,
    }).disabled,
  ).toBe(true)

  sendState({ ...manualBattle, round: 4 }, env)

  expect(command).toHaveBeenCalledTimes(1)

  await act(/Défendre/u)

  expect(command).toHaveBeenLastCalledWith(13, 1, 4, 0, 0, 0)
})
