import { afterAll, expect, it, vi } from 'vitest'
import { screen } from 'storybook/test'
import { createBattlePanel } from '../../web/battle-panel.mjs'
import {
  shownUnits,
  unitDisplayName,
  unitStats,
  unitSubtitle,
} from '../../web/battle-shown-unit.mjs'

vi.hoisted(() => {
  vi.stubGlobal(
    'Image',
    class BattleFixtureImage {
      decode(): Promise<void> {
        return Promise.resolve()
      }
    },
  )
})

afterAll(() => {
  vi.unstubAllGlobals()
})

const guard = { x: 100, y: 100, id: 1, stackId: 7, name: 'Guard' }
const orc = { ...guard, x: 200, stackId: 8, name: 'Orc', enemy: true }

it('shows the pressed troop, then the active one with its battle details', () => {
  const battleUnits = [orc, guard]
  const pressed = shownUnits({ battleUnits }, { x: 205, y: 100 })

  expect(pressed).toEqual({ target: orc, shown: orc, details: orc })

  const byStack = { stackId: 7 }

  expect(shownUnits({ battleUnits, activeUnit: byStack }, null)).toEqual({
    target: undefined,
    shown: byStack,
    details: guard,
  })

  const byKind = { id: 1 }

  expect(shownUnits({ battleUnits, activeUnit: byKind }, null).details).toBe(
    guard,
  )

  const nameless = { name: 'Unknown' }

  expect(shownUnits({ battleUnits, activeUnit: nameless }, null).details).toBe(
    nameless,
  )
  expect(shownUnits({}, null).shown).toBeUndefined()
})

it('writes only the facts the engine supplied', () => {
  const wounded = { count: 2, currentHealth: 4 }
  const shown = { shown: wounded, details: wounded }

  expect(unitSubtitle(shown, false, false)).toBe('× 2 · 4/4 HP')
  expect(unitSubtitle(shown, true, true)).toBe('4/4 PV')
  expect(unitDisplayName({}, true)).toBe('')

  const known = { attack: 5, defense: 3 }
  const texts = unitStats({ shown: known, details: undefined }, false)

  expect(texts.map(({ text }) => text)).toEqual([
    '⚔️ 5',
    '🛡️ 3',
    '💥 —',
    '💨 —',
  ])
})

function battleParts() {
  const panel = document.createElement('div')
  const heading = document.createElement('h2')

  heading.className = 'battle-turn'

  const inspect = document.createElement('button')

  inspect.dataset.ui = 'battle-inspect-current'

  const card = document.createElement('div')

  card.className = 'battle-panel-card'
  panel.append(heading, inspect, card)

  const team = document.createElement('div')

  for (const name of ['battle-auto', 'battle-retreat']) {
    const button = document.createElement('button')

    button.dataset.ui = name
    team.append(button)
  }

  document.body.replaceChildren(panel, team)

  const mount = { toggle: vi.fn() }

  const part = () => document.createElement('div')

  return {
    panel,
    team,
    scene: part(),
    selection: part(),
    subtitle: part(),
    subtitleMount: mount,
    stats: part(),
    statsMount: mount,
  }
}

it('updates the lasting effects of the shown troop in place', () => {
  const battlePanel = createBattlePanel(battleParts())

  const render = (turns: number | null): void => {
    const spellEffects = turns === null ? [] : [{ name: 'Haste', turns }]
    const battleUnits = [{ ...guard, spellEffects }]
    const state = { mode: 'battle', battleUnits, activeUnit: { stackId: 7 } }

    battlePanel.render({
      state,
      effective: state,
      selected: null,
      moving: false,
      oneClick: false,
      french: false,
      pendingAuto: null,
      pendingSpell: null,
    })
  }

  render(3)

  const line = screen.getByText('Haste · 3 rounds')

  render(2)

  expect(line.textContent).toBe('Haste · 2 rounds')

  render(null)

  expect(line.isConnected).toBe(false)
})

it('blocks the team orders while a spell is being cancelled', () => {
  const battlePanel = createBattlePanel(battleParts())
  const state = {
    mode: 'battle',
    canAct: true,
    manualControl: true,
    activeStack: 7,
    round: 1,
    canAutoCombat: true,
    canRetreat: true,
    battleUnits: [guard],
    activeUnit: guard,
  }

  const renderWith = (
    pendingSpell: Parameters<typeof battlePanel.render>[0]['pendingSpell'],
  ): boolean[] => {
    battlePanel.render({
      state,
      effective: state,
      selected: null,
      moving: false,
      oneClick: false,
      french: false,
      pendingAuto: null,
      pendingSpell,
    })

    return screen
      .getAllByRole<HTMLButtonElement>('button')
      .slice(1)
      .map(({ disabled }) => disabled)
  }

  expect(renderWith(null)).toEqual([false, false])
  expect(renderWith({ action: null })).toEqual([true, true])
})
