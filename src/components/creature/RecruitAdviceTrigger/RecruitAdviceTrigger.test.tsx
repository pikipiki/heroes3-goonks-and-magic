import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { RecruitAdviceTrigger } from './RecruitAdviceTrigger'

describe('RecruitAdviceTrigger', () => {
  it('exposes its accessible name, title and verdict', () => {
    render(
      <RecruitAdviceTrigger
        label="Conseil de recrutement"
        title="Voir le conseil"
        verdict="positive"
      />,
    )

    const trigger = screen.getByRole('button', {
      name: 'Conseil de recrutement',
    })

    expect(trigger).toHaveAccessibleName('Conseil de recrutement')
    expect(trigger).toHaveAttribute('title', 'Voir le conseil')
    expect(trigger).toHaveAttribute('data-verdict', 'positive')
  })
})
