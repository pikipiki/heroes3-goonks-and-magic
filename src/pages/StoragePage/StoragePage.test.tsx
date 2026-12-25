import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { StoragePage } from './StoragePage'
import type { StorageCleanupState } from '../../browser/storage-cleanup.types.mjs'

const MEASURED: StorageCleanupState = {
  measure: {
    gameBytes: 4096,
    saveBytes: 2048,
    otherBytes: 0,
    gameFiles: 1,
    saveFiles: 2,
  },
  step: 'waiting',
  canClear: true,
  cancelled: false,
  notice: { kind: 'none' },
}

const actions = { requestClear: vi.fn(), cancel: vi.fn(), clear: vi.fn() }

function showPage(shown: StorageCleanupState): void {
  const state = createStateStore(shown)

  render(
    <StoragePage services={{ state, actions, hostname: 'goonk.example' }} />,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  localeSession.language = 'en'
})

it('shows the address, the sizes and the way back to the game', () => {
  showPage(MEASURED)

  expect(screen.getByText('goonk.example')).toBeInTheDocument()
  expect(screen.getByText('4 KB')).toBeInTheDocument()
  expect(screen.getByText('2 KB · 2 files')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Open game' })).toHaveAttribute(
    'href',
    './game.html',
  )
})

it('waits for the measure before allowing a deletion', () => {
  showPage({ ...MEASURED, measure: null, canClear: false })

  expect(screen.getAllByText('Calculating…')).toHaveLength(2)
  expect(
    screen.getByRole('button', { name: 'Free up game storage' }),
  ).toBeDisabled()
})

it('opens and closes the help of the browser', async () => {
  const user = userEvent.setup()

  showPage(MEASURED)

  const help = screen.getByRole('button', {
    name: 'Where can I remove it in settings?',
  })

  await user.click(help)

  expect(help).toHaveAttribute('aria-expanded', 'true')
  expect(screen.getByRole('link', { name: 'Chrome help' })).toBeInTheDocument()

  await user.click(help)

  expect(help).not.toHaveAttribute('aria-controls')
  expect(screen.queryByRole('link', { name: 'Chrome help' })).toBeNull()
})

it('asks before deleting', async () => {
  const user = userEvent.setup()

  showPage(MEASURED)
  await user.click(screen.getByRole('button', { name: 'Free up game storage' }))

  expect(actions.requestClear).toHaveBeenCalledOnce()
  expect(actions.clear).not.toHaveBeenCalled()
})

it('passes both answers of the confirmation on', async () => {
  const user = userEvent.setup()

  showPage({ ...MEASURED, step: 'confirming' })
  await user.click(
    screen.getByRole('button', { name: 'Yes, delete game files' }),
  )
  await user.click(screen.getByRole('button', { name: 'Cancel' }))

  expect(actions.clear).toHaveBeenCalledOnce()
  expect(actions.cancel).toHaveBeenCalledOnce()
})
