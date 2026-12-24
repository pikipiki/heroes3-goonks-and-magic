import { screen, userEvent, within } from 'storybook/test'
import { expect, it, vi } from 'vitest'
import { mountScreen } from '../../../../tests/quality/screen-fixture.mjs'
import { CampaignList } from './CampaignList'
import type { Campaign } from '../../../browser/engine/campaign-schema.mjs'

const campaigns: readonly Campaign[] = [
  { index: 3, name: 'Long Live the Queen' },
  { index: 8, name: 'Terres <b>oubliées</b>' },
]

function mountList(shown: readonly Campaign[]) {
  const onChoose = vi.fn()
  mountScreen(
    <CampaignList
      label="Campagnes disponibles"
      emptyMessage="Aucune campagne"
      campaigns={shown}
      onChoose={onChoose}
    />,
  )
  return onChoose
}

const shownList = () =>
  within(screen.getByRole('group', { name: 'Campagnes disponibles' }))

it('shows each campaign name as plain text and reports the chosen one', async () => {
  const onChoose = mountList(campaigns)
  expect(
    shownList()
      .getAllByRole('button')
      .map((item) => item.textContent),
  ).toEqual(['Long Live the Queen', 'Terres <b>oubliées</b>'])
  expect(shownList().queryByText('Aucune campagne')).toBeNull()
  await userEvent
    .setup()
    .click(shownList().getByRole('button', { name: /Terres/u }))
  expect(onChoose).toHaveBeenCalledExactlyOnceWith(campaigns[1])
})

it('explains an empty catalogue', () => {
  mountList([])
  expect(shownList().queryByRole('button')).toBeNull()
  expect(shownList().getByText('Aucune campagne')).toBeTruthy()
})
