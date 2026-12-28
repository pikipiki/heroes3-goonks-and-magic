import '@testing-library/jest-dom/vitest'
import { act, render, screen } from '@testing-library/react'
import { createElement } from 'react'
import { expect, it } from 'vitest'

import { readMessage } from '../../src/i18n/messages'
import { showBuildingCompletion } from '../../src/pages/ConstructionPresentation/mountBuildingCompletion'
import { disposeMaterialRoot } from '../../src/providers/material/runtime.mjs'

const LABEL = readMessage('buildingCompletion.label', 'en')
const CREATURE = 'Pikeman'

it('mounts the completed construction announcement under the native host', () => {
  render(createElement('main'))

  const host = screen.getByRole('main')

  act(() => {
    showBuildingCompletion(host, { label: LABEL, creatureName: CREATURE })
  })

  expect(screen.getByRole('status')).toHaveTextContent(`${LABEL} · ${CREATURE}`)

  act(() => {
    disposeMaterialRoot(host, false)
  })
})
