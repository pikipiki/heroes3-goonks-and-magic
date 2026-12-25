import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { CampaignList } from './CampaignList'
import type { Campaign } from '../../../browser/engine/campaign-schema.mjs'

const campaigns: readonly Campaign[] = [
  { index: 3, name: 'Long Live the Queen' },
  { index: 8, name: 'Terres <b>oubliées</b>' },
]

function renderList(shown: readonly Campaign[], onChoose = vi.fn()): void {
  render(
    <CampaignList
      label="Campagnes disponibles"
      emptyMessage="Aucune campagne"
      campaigns={shown}
      onChoose={onChoose}
    />,
  )
}

it('shows each campaign name as plain text and reports the chosen one', async () => {
  const user = userEvent.setup()
  const onChoose = vi.fn()

  renderList(campaigns, onChoose)

  expect(
    screen.getByRole('group', { name: 'Campagnes disponibles' }),
  ).toBeInTheDocument()
  expect(
    screen.getByRole('button', { name: 'Long Live the Queen' }),
  ).toBeInTheDocument()
  expect(screen.queryByText('Aucune campagne')).not.toBeInTheDocument()

  await user.click(
    screen.getByRole('button', { name: 'Terres <b>oubliées</b>' }),
  )

  expect(onChoose).toHaveBeenCalledExactlyOnceWith(campaigns[1])
})

it('explains an empty catalogue', () => {
  renderList([])

  expect(screen.queryByRole('button')).not.toBeInTheDocument()
  expect(screen.getByText('Aucune campagne')).toBeInTheDocument()
})
