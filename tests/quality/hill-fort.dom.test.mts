import { screen, within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createHillFort } from '../../generated/web/hill-fort.mjs'
import { setLanguage } from '../../generated/web/i18n.mjs'
import { setupUser } from './mobile-user-fixtures.mjs'
import type {
  FortOperation,
  FortQuote,
  FortTroop,
} from '../../src/browser/engine/hill-fort-schema.mts'
import type { HillFort, HillFortFrame } from '../../src/browser/hill-fort.mts'

const WINDOW_TOKEN = 7
const NEXT_HASH = 42
const ORDER = { upgrade: 1, close: 2 }
const ARCHER_ONLY = 0b10

const command = vi.fn()
const report = vi.fn()
const drawImage = vi.fn()
const clearRect = vi.fn()

interface OpenedFort {
  readonly fort: HillFort
  readonly root: HTMLElement
  readonly source: HTMLCanvasElement
  readonly receive: (frame?: HillFortFrame) => void
}

function goldOnly(gold: number): readonly number[] {
  return [0, 0, 0, 0, 0, 0, gold]
}

function troopQuote(
  slot: number,
  name: string,
  gold: number,
  change: Partial<FortTroop> = {},
): FortTroop {
  return {
    slot,
    name,
    count: 4,
    available: true,
    limited: false,
    targetName: `Elite ${name}`,
    cost: [...goldOnly(gold)],
    rect: { x: 10 * slot, y: 20, w: 58, h: 64 },
    ...change,
  }
}

const PIKEMAN = troopQuote(0, 'Pikeman', 100)

const QUOTE: FortQuote = {
  title: 'Hill Fort',
  hash: 41,
  armyId: 5,
  units: [
    PIKEMAN,
    troopQuote(1, 'Archer', 300),
    troopQuote(2, 'Angel', 0, { available: false }),
  ],
}

function operation(change: Partial<FortOperation>): FortOperation {
  return { hash: QUOTE.hash, armyId: QUOTE.armyId, status: 'done', ...change }
}

function prepareFort(): OpenedFort {
  const root = document.createElement('main')
  const playArea = document.createElement('div')
  const source = document.createElement('canvas')

  playArea.className = 'mobile-play'
  root.append(playArea)
  document.body.replaceChildren(root)

  const fort = createHillFort({ root, command })

  function receive(frame: HillFortFrame = {}): void {
    fort.update({
      windowToken: WINDOW_TOKEN,
      turn: true,
      resources: goldOnly(1000),
      hillFort: QUOTE,
      ...frame,
    })
    fort.paint(source)
  }

  return { fort, root, source, receive }
}

function press(name: string): Promise<void> {
  return setupUser().click(screen.getByRole('button', { name }))
}

function choose(name: string): Promise<void> {
  return setupUser().click(screen.getByRole('checkbox', { name }))
}

function getContext(): { clearRect: () => void; drawImage: () => void } {
  return { clearRect, drawImage }
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('reportError', report)
  Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
    configurable: true,
    value: getContext,
  })
})

afterEach(() => {
  document.body.replaceChildren()
  setLanguage('en')
  vi.unstubAllGlobals()
})

it('upgrades the chosen troops once the player confirms the quote', async () => {
  const { root, receive } = prepareFort()

  receive()

  const panel = screen.getByRole('region', { name: 'Hill Fort' })

  expect(root.dataset).toHaveProperty('hillFort', 'true')
  expect(drawImage).toHaveBeenCalledTimes(QUOTE.units.length)
  expect(screen.getByRole('checkbox', { name: 'Angel' })).toHaveProperty(
    'disabled',
    true,
  )

  await choose('Archer')
  await press('Upgrade')

  expect(within(panel).getByText('Confirm upgrades')).toBeTruthy()
  expect(command).not.toHaveBeenCalled()

  await press('Confirm')

  expect(command).toHaveBeenCalledExactlyOnceWith(
    ORDER.upgrade,
    ARCHER_ONLY,
    QUOTE.hash,
    WINDOW_TOKEN,
  )

  receive({
    hillFort: { ...QUOTE, hash: NEXT_HASH },
    hillFortOperation: operation({ completedSteps: 1 }),
  })

  expect(await within(panel).findByText('Stacks upgraded: 1')).toBeTruthy()
  expect(screen.getByRole('checkbox', { name: 'Archer' })).toHaveProperty(
    'checked',
    false,
  )
})

it('refuses an upgrade that costs more than the player owns', async () => {
  const { receive } = prepareFort()

  receive({ resources: goldOnly(350) })

  await press('Check all')

  expect(screen.getByText('Not enough resources')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Upgrade' })).toHaveProperty(
    'disabled',
    true,
  )

  await press('Upgrade')

  expect(command).not.toHaveBeenCalled()

  await choose('Archer')

  expect(screen.queryByText('Not enough resources')).toBeNull()
  expect(screen.getByRole('button', { name: 'Upgrade' })).toHaveProperty(
    'disabled',
    false,
  )
})

it('leaves the fort without buying anything', async () => {
  const { fort, root, source, receive } = prepareFort()

  receive()

  const panel = screen.getByRole('region', { name: 'Hill Fort' })

  await press('Check all')
  await press('Upgrade')
  await press('Cancel')

  expect(screen.getByText('Stacks selected: 2')).toBeTruthy()

  await press('Close')

  expect(command).toHaveBeenCalledExactlyOnceWith(
    ORDER.close,
    0,
    0,
    WINDOW_TOKEN,
  )

  fort.update({})
  fort.update({})

  expect(panel.isConnected).toBe(false)
  expect(root.dataset).not.toHaveProperty('hillFort')
  expect(fort.paint(source)).toBe(false)

  receive()

  expect(screen.getByText('Stacks selected: 0')).toBeTruthy()
})

it('waits for a late answer and gives the choice back after an interruption', async () => {
  const { receive } = prepareFort()

  receive()

  await press('Check all')
  await press('Upgrade')
  await press('Confirm')

  expect(screen.getByText('Upgrading…')).toBeTruthy()

  receive()
  receive({ hillFortOperation: operation({ status: 'running' }) })
  receive({ hillFortOperation: operation({ armyId: 6 }) })
  receive({ hillFortOperation: operation({ hash: 40 }) })

  expect(screen.getByText('Upgrading…')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Confirm' })).toHaveProperty(
    'disabled',
    true,
  )

  await press('Confirm')

  expect(command).toHaveBeenCalledOnce()

  receive({
    hillFortOperation: operation({ status: 'failed', completedSteps: 1 }),
  })

  expect(
    await screen.findByText('Upgrade interrupted. Stacks upgraded: 1'),
  ).toBeTruthy()

  await choose('Pikeman')

  expect(screen.getByText('Stacks selected: 1')).toBeTruthy()
  expect(screen.queryByText(/^Upgrade interrupted/u)).toBeNull()
})

it.each<readonly [string, unknown]>([
  ['a word', 'closed'],
  ['a late hash', { ...QUOTE, hash: 'late' }],
  ['no troop list', { hash: 41, armyId: 5, title: 'Hill Fort' }],
  ['an empty troop', { ...QUOTE, units: [null] }],
  [
    'a price without its resources',
    { ...QUOTE, units: [{ ...PIKEMAN, cost: 100 }] },
  ],
])(
  'refuses a quote whose content is not usable: %s',
  (_description, hillFort) => {
    const { fort, source, receive } = prepareFort()

    receive({ hillFort })
    receive({ hillFort })

    expect(report).toHaveBeenCalledOnce()
    expect(screen.queryByRole('region', { name: 'Hill Fort' })).toBeNull()
    expect(fort.paint(source)).toBe(false)
  },
)

it('needs the window of the game to send an order', () => {
  const { receive } = prepareFort()

  receive({ windowToken: undefined })

  expect(report).toHaveBeenCalledOnce()
  expect(screen.queryByRole('region', { name: 'Hill Fort' })).toBeNull()
})

it('keeps the last usable quote on screen', () => {
  const { receive } = prepareFort()

  receive()
  receive({ hillFort: { ...QUOTE, armyId: 'late' } })

  expect(report).toHaveBeenCalledOnce()
  expect(screen.getByRole('checkbox', { name: 'Archer' })).toBeTruthy()
})

it('describes limited troops and pictures without a place', async () => {
  const { receive } = prepareFort()

  receive({
    hillFort: {
      ...QUOTE,
      units: [
        troopQuote(0, 'Pikeman', 0),
        troopQuote(1, 'Archer', 0, { rect: null }),
        troopQuote(2, 'Angel', 0, { rect: { x: 1, y: 1, w: 5, h: 0 } }),
        {
          slot: 3,
          name: 'Monk',
          count: 2,
          available: false,
          limited: true,
        },
      ],
    },
  })

  expect(report).not.toHaveBeenCalled()
  expect(drawImage).toHaveBeenCalledOnce()
  expect(screen.getByText('Unavailable at this fort')).toBeTruthy()

  await press('Check all')

  expect(screen.getByRole('checkbox', { name: 'Monk' })).toHaveProperty(
    'checked',
    false,
  )
  expect(screen.getByText('Stacks selected: 3')).toBeTruthy()

  await press('Uncheck all')

  expect(screen.getByText('Stacks selected: 0')).toBeTruthy()
})

it.each<readonly [string, string]>([
  ['changed', 'The quote changed. Review the current selection.'],
  ['done', 'Stacks upgraded: 0'],
])('announces an order that ended as %s', async (status, receipt) => {
  const { receive } = prepareFort()

  receive()

  await press('Check all')
  await press('Upgrade')
  await press('Confirm')

  receive({ hillFortOperation: operation({ status }) })

  expect(await screen.findByText(receipt)).toBeTruthy()
})

it('forgets the choice when the quote changes', async () => {
  const { receive } = prepareFort()

  receive()

  await press('Check all')

  receive({ resources: goldOnly(900) })

  expect(screen.getByText('Stacks selected: 2')).toBeTruthy()

  receive({ hillFort: { ...QUOTE, hash: NEXT_HASH } })

  expect(await screen.findByText('Stacks selected: 0')).toBeTruthy()
})

it('waits when another player is active', () => {
  const { receive } = prepareFort()

  receive({ turn: false })

  expect(screen.getByRole('button', { name: 'Check all' })).toHaveProperty(
    'disabled',
    true,
  )
  expect(screen.getByRole('button', { name: 'Upgrade' })).toHaveProperty(
    'disabled',
    true,
  )
})
