import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { readMessage } from '../../../i18n/messages'
import { CreatureDetailTabs } from './CreatureDetailTabs'

const SHEET_LABEL = readMessage('creatureDetail.sheet', 'en')
const DESCRIPTION_LABEL = readMessage('creatureDetail.description', 'en')
const STATISTICS_LABEL = readMessage('creatureDetail.experience', 'en')

async function verifiesCreatureDetailTabs(): Promise<void> {
  const handleSelect = vi.fn()
  const user = userEvent.setup()

  render(
    <CreatureDetailTabs
      selected="description"
      label={SHEET_LABEL}
      descriptionLabel={DESCRIPTION_LABEL}
      statisticsLabel={STATISTICS_LABEL}
      onSelect={handleSelect}
    />,
  )

  const tabList = screen.getByRole('tablist', {
    name: SHEET_LABEL,
  })
  const descriptionTab = screen.getByRole('tab', { name: DESCRIPTION_LABEL })
  const statisticsTab = screen.getByRole('tab', { name: STATISTICS_LABEL })

  expect(tabList).toBeInTheDocument()
  expect(descriptionTab).toHaveAttribute('aria-selected', 'true')
  expect(descriptionTab).toHaveAttribute('aria-pressed', 'true')
  expect(statisticsTab).toHaveAttribute('aria-selected', 'false')
  expect(statisticsTab).toHaveAttribute('aria-pressed', 'false')

  await user.click(statisticsTab)

  expect(handleSelect).toHaveBeenCalledWith('statistics')

  await user.click(descriptionTab)

  expect(handleSelect).toHaveBeenLastCalledWith('description')
}

it('exposes accessible tabs and reports selection', verifiesCreatureDetailTabs)
