import '@testing-library/jest-dom/vitest'
import { screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import {
  disposeMaterialRoot,
  showHostedDeleteConfirmation,
} from '../../src/main.tsx'

const dialogHost = document.createElement('main')

beforeEach(() => {
  document.body.replaceChildren(dialogHost)
})

afterEach(() => {
  disposeMaterialRoot(dialogHost, false)
})

it('mounts the hosted deletion warning through the shared entry point', () => {
  showHostedDeleteConfirmation(dialogHost, {
    title: 'Delete this game?',
    explanation: 'Everyone will lose access.',
  })

  expect(
    screen.getByRole('heading', { name: 'Delete this game?' }),
  ).toBeVisible()
  expect(screen.getByText('Everyone will lose access.')).toBeVisible()
})
