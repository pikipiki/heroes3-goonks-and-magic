import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  activeUnitSchema,
  battleSchema,
  cameraSchema,
  cellSchema,
  targetSchema,
} from '../../web/engine/battle-schema.mjs'
import { safeParse } from '../../web/engine/schema.mjs'
import { config } from '../../web/engine/schema-runtime.mjs'

import type { Mock } from 'vitest'

declare const reportError: Mock<(error: TypeError) => void>

const root = resolve(import.meta.dirname, '../..')

const read = (file: string): string => readFileSync(join(root, file), 'utf8')

const isBattle = (value: {
  battleUnits?: unknown
  battleCells?: unknown
}): boolean =>
  Array.isArray(value.battleUnits) && Array.isArray(value.battleCells)

function battlesIn(value: unknown): object[] {
  if (value === null || typeof value !== 'object') return []

  const nested = Object.values(value).flatMap(battlesIn)

  return isBattle(value) ? [value, ...nested] : nested
}

const unit = { x: 1, y: 2, stackId: 7 }

let checkBattleState: typeof import('../../web/engine/state-check.mjs').checkBattleState

beforeEach(async () => {
  vi.resetModules()
  vi.stubGlobal('reportError', vi.fn())
  ;({ checkBattleState } = await import('../../web/engine/state-check.mjs'))
})
afterEach(() => vi.unstubAllGlobals())

it('never compiles code from text', () => {
  const schemaSettings: unknown = config()

  if (!(schemaSettings instanceof Object) || !('jitless' in schemaSettings)) {
    throw new Error('Missing schema runtime settings')
  }

  expect(schemaSettings.jitless).toBe(true)
})

it.each([
  'outputs/native-evidence/earned-xp-persistence/report.json',
  'outputs/wog-priorities-0.4.147/native-eyes-range158.json',
  'outputs/wog-priorities-0.4.147/adventure167/creatures/status305-310-312.json',
])('accepts every battle the real engine sent in %s', (file) => {
  const battles = battlesIn(JSON.parse(read(file)))

  expect(battles.length).toBeGreaterThan(0)

  for (const battle of battles) checkBattleState(battle)

  expect(reportError).not.toHaveBeenCalled()
})

const bridgeSources = [
  'work/vcmi-wasm/client/MobileBridge.cpp',
  'work/vcmi-wasm/client/battle/BattleInterface.cpp',
]

it('describes the fields the engine writes, and healing which it never sends', () => {
  const engine = bridgeSources.map(read).join('')
  const fields = [
    battleSchema,
    cellSchema,
    targetSchema,
    cameraSchema,
    activeUnitSchema,
  ].flatMap(({ shape }) => Object.keys(shape))
  const missing = fields.filter((field) => !engine.includes(`["${field}"]`))

  expect(missing).toEqual(['canHealOrBuff'])
})

it('accepts a field it does not know', () => {
  checkBattleState({ mode: 'battle', newEngineField: { depth: 1 } })

  expect(reportError).not.toHaveBeenCalled()
})

it('reports each unexpected value once and lets the battle continue', () => {
  const broken = {
    round: '1',
    battleUnits: [unit, { ...unit, x: null }, { ...unit, x: null }],
  }

  checkBattleState(broken)
  checkBattleState(broken)

  expect(reportError.mock.calls.map(([error]) => error.message)).toEqual([
    'Unexpected engine state: round (invalid_type)',
    'Unexpected engine state: battleUnits.#.x (invalid_type)',
  ])
})

it('reports a state that is not an object', () => {
  checkBattleState(null)

  expect(reportError.mock.calls).toEqual([
    [new TypeError('Unexpected engine state:  (invalid_type)')],
  ])
})

it('reads a camera without an actor', () => {
  expect(safeParse(cameraSchema, { actor: null }).success).toBe(true)
})
