import '@testing-library/jest-dom/vitest'
import { screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { disposeMaterialRoot, showOnlineLobbyNotice } from '../../src/main.tsx'

const lobby = document.createElement('main')

beforeEach(() => {
  document.body.replaceChildren(lobby)
})

afterEach(() => {
  disposeMaterialRoot(lobby, false)
})

it('mounts the scenario loading notice through the shared entry point', () => {
  showOnlineLobbyNotice(lobby, {
    kind: 'scenarios',
    message: 'Loading scenarios…',
  })

  expect(screen.getByRole('status')).toHaveTextContent('Loading scenarios…')
})
