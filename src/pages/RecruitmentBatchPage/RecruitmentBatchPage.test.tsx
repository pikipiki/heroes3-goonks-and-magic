import { act, render, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { RecruitmentBatchPage } from './RecruitmentBatchPage'
import type { StateStore } from '../../browser/engine/state-store.types.mjs'
import type { BatchScreenState } from '../../browser/recruitment-batch.mjs'
import type { RecruitedUnit } from '../../browser/recruitment-batch-rows.types.mjs'

const PIKEMAN = { id: 1, key: 'core:pikeman', name: 'Pikeman', icon: 'p.png' }
const ARCHER = { id: 4, key: 'core:archer', name: 'Archer', icon: '' }

const QUESTION: BatchScreenState = {
  step: 'question',
  rows: [
    { level: 0, count: 5, unit: PIKEMAN },
    { level: 1, count: 1, unit: ARCHER },
  ],
}

function iconOf({ icon }: RecruitedUnit): string {
  return icon
}

const confirm = vi.fn()
const pictureOf = vi.fn(iconOf)
const close = vi.fn()

function show(shown: BatchScreenState): StateStore<BatchScreenState> {
  const state = createStateStore(shown)

  render(
    <RecruitmentBatchPage
      services={{
        state,
        sheet: document.body,
        pictureOf,
        confirm,
        close,
      }}
    />,
  )

  return state
}

beforeEach(() => {
  localeSession.language = 'en'
  vi.clearAllMocks()
})

it('asks before recruiting everything', async () => {
  const user = userEvent.setup()
  const state = show(QUESTION)
  const [pikemen, archers] = screen.getAllByRole('article')

  expect(pikemen).toHaveTextContent('Pikeman5 available')
  expect(archers).toHaveTextContent('Archer1 available')

  await user.click(screen.getByRole('button', { name: 'Recruit all' }))
  await user.click(screen.getByRole('button', { name: 'Cancel' }))

  expect(confirm).toHaveBeenCalledOnce()
  expect(close).toHaveBeenCalledOnce()

  act(() => state.publish({ ...QUESTION, step: 'waiting' }))

  expect(screen.getByRole('button', { name: 'Recruiting…' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeEnabled()
})

it('reports what was recruited and what is left', async () => {
  const user = userEvent.setup()

  show({
    step: 'result',
    rows: [
      { level: 0, count: 2, unit: PIKEMAN, recruited: 3 },
      { level: 1, count: 0, unit: ARCHER, recruited: 1 },
    ],
  })

  expect(screen.getByText('3 recruited · 2 available')).toBeInTheDocument()
  expect(screen.getByText('1 recruited · 0 available')).toBeInTheDocument()
  expect(screen.getByRole('status')).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Back' }))

  expect(close).toHaveBeenCalledOnce()
  expect(confirm).not.toHaveBeenCalled()
})

it('counts one creature in the singular in French', () => {
  localeSession.language = 'fr'
  show({
    step: 'result',
    rows: [{ level: 1, count: 1, unit: ARCHER, recruited: 1 }],
  })

  expect(screen.getByText('1 recrutée · 1 disponible')).toBeInTheDocument()
})

it('draws the portrait of a creature without a native picture', () => {
  show(QUESTION)

  const [pikemen, archers] = screen.getAllByRole('article')

  expect(pikemen && within(pikemen).getByRole('img')).toHaveAttribute(
    'src',
    'p.png',
  )
  expect(archers && within(archers).getByRole('img')).toHaveAttribute(
    'data-creature-key',
    'core:archer',
  )
})
