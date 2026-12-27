import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import { readMessage } from '../../../i18n/messages'
import { CreatureSheetHeading } from './CreatureSheetHeading'

it('renders a selected stack count in the title', () => {
  const creatureName = readMessage('creaturePortrait.fallback', 'en')

  render(
    <h2>
      <CreatureSheetHeading name={creatureName} stackCount={2} />
    </h2>,
  )

  expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
    `${creatureName} × 2`,
  )
})
