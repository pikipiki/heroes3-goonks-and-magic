import '@testing-library/jest-dom/vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createElement } from 'react'
import { expect, it, vi } from 'vitest'

import { readMessage } from '../../src/i18n/messages'
import { showCreatureDetailTabs } from '../../src/pages/CreatureDetail/mountCreatureDetailTabs'
import { disposeMaterialRoot } from '../../src/ui/runtime.mjs'

const SHEET_LABEL = readMessage('creatureDetail.sheet', 'en')
const DESCRIPTION_LABEL = readMessage('creatureDetail.description', 'en')
const STATISTICS_LABEL = readMessage('creatureDetail.experience', 'en')

async function changesMountedSelection(): Promise<void> {
  const handleSelect = vi.fn()
  const user = userEvent.setup()

  render(createElement('main'))

  const host = screen.getByRole('main')

  act(() => {
    showCreatureDetailTabs(host, {
      selected: 'description',
      label: SHEET_LABEL,
      descriptionLabel: DESCRIPTION_LABEL,
      statisticsLabel: STATISTICS_LABEL,
      onSelect: handleSelect,
    })
  })

  const statistics = screen.getByRole('tab', { name: STATISTICS_LABEL })

  await user.click(statistics)

  expect(statistics).toHaveAttribute('aria-selected', 'true')
  expect(handleSelect).toHaveBeenCalledWith('statistics')
  expect(screen.getByRole('tabpanel')).toHaveAttribute('tabindex', '0')

  act(() => {
    disposeMaterialRoot(host, false)
  })
}

it(
  'keeps the mounted tabs and the selected state in sync',
  changesMountedSelection,
)
