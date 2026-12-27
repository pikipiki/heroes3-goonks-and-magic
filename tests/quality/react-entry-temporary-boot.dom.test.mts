import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createStateStore } from '../../generated/web/engine/state-store.mjs'
import {
  disposeMaterialRoot,
  showTemporaryBootFailure,
  showTemporaryBootStage,
} from '../../src/main.tsx'

const splash = document.createElement('main')

beforeEach(() => {
  document.body.replaceChildren(splash)
})

afterEach(() => {
  disposeMaterialRoot(splash, false)
})

it('mounts the current startup stage through the shared entry point', () => {
  const startup = createStateStore({
    stepLabel: 'Step 1 of 2',
    title: 'Loading the engine',
    detail: 'Checking game files',
    note: 'The first load may take a moment.',
  })

  const store = { getSnapshot: startup.read, subscribe: startup.subscribe }

  showTemporaryBootStage(splash, { store })

  expect(screen.getByText('Loading the engine')).toBeTruthy()
  expect(screen.getByText('Checking game files')).toBeTruthy()
})

it('leaves the startup failure retry connected to its caller', async () => {
  const onRetry = vi.fn()
  const user = userEvent.setup()

  showTemporaryBootFailure(splash, {
    message: 'Game files could not be loaded.',
    retryLabel: 'Retry',
    onRetry,
  })
  await user.click(screen.getByRole('button', { name: 'Retry' }))

  expect(screen.getByText('Game files could not be loaded.')).toBeTruthy()
  expect(onRetry).toHaveBeenCalledOnce()
})
