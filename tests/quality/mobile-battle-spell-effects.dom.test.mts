import { screen, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { sendState } from './mobile-fixtures.mts'
import { closeGame, openGame } from './mobile-game-fixtures.mts'
import type { GameFixture } from './mobile-game-fixtures.mts'

interface BattleLabelsCase {
  language: typeof localeSession.language
  preparing: string
  tactics: string
  fighting: string
  commander: string
  health: string
  damage: string
  speed: string
}

let environment: GameFixture['env']
let app: GameFixture['root']

beforeAll(async () => {
  const game = await openGame({ wide: true })

  environment = game.env
  app = game.root
})

afterAll(() => closeGame(environment))

it.each<['fr' | 'en', 'tours' | 'rounds']>([
  ['fr', 'tours'],
  ['en', 'rounds'],
])(
  'mounts the spell-effects line only while there are visible effects in %s',
  (language, durationLabel) => {
    localeSession.language = language
    sendState({ mode: 'map' }, environment)

    const troop = {
      stackId: 7,
      id: 1,
      name: 'Archer',
      count: 10,
      x: 124,
      y: 238,
    }
    const battle = {
      mode: 'battle',
      round: 2,
      turn: true,
      canAct: true,
      activeStack: troop.stackId,
      activeUnit: troop,
      battleUnits: [troop],
    }

    const effects = () => within(app).queryByText(/ · permanent$/u)

    sendState(battle, environment)

    expect(effects()).toBeNull()

    const enchanted = {
      ...battle,
      battleUnits: [
        {
          ...troop,
          spellEffects: [
            { name: 'Shield', turns: 2 },
            { name: 'Blind', turns: 0 },
          ],
        },
      ],
    }

    sendState(enchanted, environment)

    const firstLine = effects()

    if (firstLine === null) {
      throw new Error('Missing spell-effects line')
    }

    expect(firstLine.textContent).toBe(
      `Shield · 2 ${durationLabel} • Blind · permanent`,
    )

    sendState({ ...enchanted, round: 3 }, environment)

    expect(effects()).toBe(firstLine)

    sendState({ ...enchanted, autoCombat: true }, environment)

    expect(effects()).toBeNull()

    sendState(enchanted, environment)

    const restoredLine = effects()

    if (restoredLine === null) {
      throw new Error('Missing restored spell-effects line')
    }

    expect(restoredLine.textContent).toBe(firstLine.textContent)
    expect(effects()).not.toBe(firstLine)

    sendState(battle, environment)

    expect(effects()).toBeNull()
  },
)

it.each<BattleLabelsCase>([
  {
    language: 'fr',
    preparing: 'Préparation du combat',
    tactics: 'Placement des troupes',
    fighting: 'Combat en cours',
    commander: 'Commandant',
    health: 'PV',
    damage: 'Dégâts',
    speed: 'Vitesse',
  },
  {
    language: 'en',
    preparing: 'Combat preparation',
    tactics: 'Placing army',
    fighting: 'Battle in progress',
    commander: 'Commander',
    health: 'HP',
    damage: 'Damage',
    speed: 'Speed',
  },
])(
  'uses native status labels and late commander stats in $language',
  ({
    language,
    preparing,
    tactics,
    fighting,
    commander,
    health,
    damage,
    speed,
  }) => {
    localeSession.language = language
    sendState({ mode: 'map' }, environment)

    const waiting = {
      mode: 'battle',
      round: 0,
      turn: true,
      canAct: false,
      battleUnits: [],
    }

    const titled = (name: string) =>
      within(app).queryAllByRole('heading', { level: 2, name }).length === 1

    const inspect = () =>
      within(app).getByRole<HTMLButtonElement>('button', {
        name: /^(?:View details|Voir la fiche)/u,
      })

    sendState(waiting, environment)

    expect(titled(preparing)).toBe(true)
    expect(inspect().disabled).toBe(true)
    expect(inspect().getAttribute('aria-label')).toBe(
      language === 'fr' ? 'Voir la fiche' : 'View details',
    )
    expect(screen.queryByTitle(damage)).toBeNull()

    sendState(
      { ...waiting, tacticsMode: true, canEndTactics: true },
      environment,
    )

    expect(titled(tactics)).toBe(true)

    sendState({ ...waiting, round: 1 }, environment)

    expect(titled(fighting)).toBe(true)

    const unit = {
      stackId: 7,
      id: 1,
      commander: true,
      count: 1,
      attack: 6,
      defense: 5,
      damageMin: 4,
      damageMax: 4,
      health: 15,
      x: 124,
      y: 238,
    }

    sendState(
      {
        ...waiting,
        round: 1,
        canAct: true,
        activeUnit: unit,
        activeStack: unit.stackId,
        battleUnits: [unit],
      },
      environment,
    )

    expect(titled(`👑 ${commander}`)).toBe(true)
    expect(within(app).getByText(`× 1 · 15/15 ${health}`)).not.toBeNull()
    expect(screen.getByTitle(damage).textContent).toBe('💥 4')
    expect(screen.getByTitle(speed).textContent).toBe('💨 —')
  },
)
