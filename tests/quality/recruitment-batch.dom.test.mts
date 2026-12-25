import { screen, userEvent, within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../generated/web/engine/order-codes.mjs'
import { setLanguage } from '../../generated/web/i18n.mjs'
import { createRecruitmentBatch } from '../../generated/web/recruitment-batch.mjs'
import { disposeMaterialRoot } from '../../web/ui/mui-runtime.mjs'
import { requestGroupRecruitment } from './browser-signal-fixtures.mjs'
import { creature, hallFrame, stockOf } from './recruitment-fixtures.mts'
import { flushAsync, simulateClock } from './simulated-clock-fixture.mjs'
import type { RecruitmentBatch } from '../../src/browser/recruitment-batch.mts'
import type { HallFrame } from './recruitment-fixtures.mts'

const SETTLE_DELAY = 350
const ANSWER_LIMIT = 2200
const UNREADABLE = { ...hallFrame(), armies: null }

interface OpenedBatch {
  readonly root: HTMLElement
  readonly batch: RecruitmentBatch
  readonly user: ReturnType<typeof userEvent.setup>
  readonly askPlayer: () => Promise<void>
  readonly receive: (extra?: Partial<HallFrame>) => void
}

const command = vi.fn()
const openSheet = vi.fn<(name: string, title: string) => void>()
const reportError = vi.fn()
const pictureOf = vi.fn().mockReturnValue('')

let body = document.createElement('div')

function openTown(first: Partial<HallFrame> = {}): OpenedBatch {
  const root = document.createElement('div')
  const sheet = document.createElement('section')
  let frame = hallFrame(first)

  body = document.createElement('div')
  sheet.className = 'mobile-sheet'
  sheet.append(body)
  root.append(sheet)
  document.body.replaceChildren(root)

  function readFrame(): HallFrame {
    return frame
  }

  function closeSheet(): void {
    delete root.dataset['sheet']
    disposeMaterialRoot(body, false)
  }

  openSheet.mockImplementation((name: string) => {
    root.dataset['sheet'] = name
  })

  const batch = createRecruitmentBatch({
    root,
    body,
    getState: readFrame,
    openSheet,
    closeSheet,
    command,
    pictureOf,
  })

  function receive(extra: Partial<HallFrame> = {}): void {
    frame = hallFrame(extra)
    batch.update(frame)
  }

  async function askPlayer(): Promise<void> {
    requestGroupRecruitment(root)
    await flushAsync(0)
  }

  return {
    root,
    batch,
    user: userEvent.setup({ advanceTimers: vi.advanceTimersByTime }),
    askPlayer,
    receive,
  }
}

function shownRows(): readonly (string | null)[] {
  return screen
    .getAllByRole('article')
    .map((article) => within(article).getByRole('heading').textContent)
}

beforeEach(() => {
  simulateClock()
  setLanguage('en')
  vi.clearAllMocks()
  vi.stubGlobal('reportError', reportError)
})

afterEach(() => {
  disposeMaterialRoot(body, false)
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('recruits the best built forms once and reports the stock left', async () => {
  const { root, user, askPlayer, receive } = openTown()

  receive()
  await askPlayer()

  expect(openSheet).toHaveBeenLastCalledWith(
    'recruit-all',
    'Recruit all creatures',
  )
  expect(shownRows()).toEqual(['Halberdier & <Pike>', 'Archer'])
  expect(screen.getByText('5 available')).toBeTruthy()

  const confirm = screen.getByRole('button', { name: 'Recruit all' })

  await user.click(confirm)
  await user.click(confirm)
  await askPlayer()

  expect(confirm).toHaveProperty('disabled', true)
  expect(confirm.textContent).toBe('Recruiting…')
  expect(command).toHaveBeenCalledExactlyOnceWith(orderCodes.recruitAll)

  receive(stockOf(5, 1))
  receive(stockOf(2, 1))
  await flushAsync(SETTLE_DELAY - 1)
  receive(stockOf(2, 0))
  await flushAsync(SETTLE_DELAY - 1)

  expect(root.dataset['sheet']).toBe('recruit-all')

  await flushAsync(1)

  expect(openSheet).toHaveBeenLastCalledWith(
    'recruitment-summary',
    'Recruited creatures',
  )
  expect(screen.getByRole('status')).toBeTruthy()
  expect(screen.getByText('3 recruited · 2 available')).toBeTruthy()
  expect(screen.getByText('1 recruited · 0 available')).toBeTruthy()

  await user.click(screen.getByRole('button', { name: 'Back' }))

  expect(root.dataset['sheet']).toBeUndefined()
  expect(screen.queryByRole('button')).toBeNull()
})

it('sends nothing when the player cancels', async () => {
  const { root, user, askPlayer } = openTown()

  await askPlayer()
  await user.click(screen.getByRole('button', { name: 'Cancel' }))
  await flushAsync(ANSWER_LIMIT)

  expect(root.dataset['sheet']).toBeUndefined()
  expect(command).not.toHaveBeenCalled()
})

it('answers after a while when the stock did not move', async () => {
  const { batch, user, askPlayer, receive } = openTown()

  await askPlayer()
  await user.click(screen.getByRole('button', { name: 'Recruit all' }))
  batch.update({ mode: 'town' })
  receive()
  await flushAsync(ANSWER_LIMIT)

  expect(screen.getByText('0 recruited · 5 available')).toBeTruthy()
})

it('waits for the hall to come back before the report', async () => {
  const { root, user, askPlayer, receive } = openTown()

  await askPlayer()
  await user.click(screen.getByRole('button', { name: 'Recruit all' }))
  receive({ mode: 'town' })
  await flushAsync(ANSWER_LIMIT)

  expect(root.dataset['sheet']).toBe('recruit-all')

  receive({ fortFamilies: [] })
  await flushAsync(ANSWER_LIMIT)

  expect(root.dataset['sheet']).toBe('recruitment-summary')
  expect(screen.getByText('0 recruited · 5 available')).toBeTruthy()
})

it('drops the report when the sheet or the game is left', async () => {
  const { root, batch, user, askPlayer, receive } = openTown()

  await askPlayer()
  await user.click(screen.getByRole('button', { name: 'Recruit all' }))
  root.dataset['sheet'] = ''
  await flushAsync(ANSWER_LIMIT)
  await askPlayer()
  await user.click(screen.getByRole('button', { name: 'Recruit all' }))
  batch.update({ mode: 'menu' })
  await flushAsync(ANSWER_LIMIT)
  receive()

  expect(openSheet.mock.calls.map(([name]) => name)).toEqual([
    'recruit-all',
    'recruit-all',
  ])
})

it('asks nothing outside the turn or without a readable hall', async () => {
  const { user, askPlayer, receive } = openTown({ turn: false })

  await askPlayer()

  expect(openSheet).not.toHaveBeenCalled()

  receive()
  await askPlayer()
  receive({ turn: false })
  await user.click(screen.getByRole('button', { name: 'Recruit all' }))

  expect(command).not.toHaveBeenCalled()
})

it('keeps waiting when a frame cannot be read', async () => {
  const { batch, user, askPlayer } = openTown({
    fortFamilies: [
      { level: 0, count: 0, variants: [creature({ built: false })] },
    ],
  })

  await askPlayer()
  await user.click(screen.getByRole('button', { name: 'Recruit all' }))
  batch.update(UNREADABLE)

  expect(reportError).toHaveBeenCalledOnce()
  expect(screen.queryByRole('article')).toBeNull()
})
