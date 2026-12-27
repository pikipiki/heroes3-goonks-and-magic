import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { readMessage } from '../../../i18n/messages'
import { BuildingCompletedNotice } from './BuildingCompletedNotice'

const CREATURE_NAME = readMessage('creaturePortrait.fallback', 'en')

describe('BuildingCompletedNotice', () => {
  it('shows the building completion notice', () => {
    const exampleLabel = readMessage('buildingCompletion.label', 'en')
    const expectedStatus = `${exampleLabel} · ${CREATURE_NAME}`

    render(
      <BuildingCompletedNotice
        label={exampleLabel}
        creatureName={CREATURE_NAME}
      />,
    )

    const statusNotice = screen.getByRole('status')

    expect(statusNotice.textContent).toBe(expectedStatus)
  })
})
