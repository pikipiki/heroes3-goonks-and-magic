import { screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import {
  disposeMaterialRoot,
  showScenarioFilterEmptyNotice,
} from '../../src/main.tsx'

const notice = document.createElement('div')

beforeEach(() => {
  document.body.replaceChildren(notice)
})

afterEach(() => {
  disposeMaterialRoot(notice, false)
})

it('mounts the empty filter notice through the shared entry point', () => {
  showScenarioFilterEmptyNotice(notice, 'No maps match your search.')

  expect(screen.getByText('No maps match your search.')).toBeTruthy()
})
