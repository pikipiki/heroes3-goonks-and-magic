import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { createStateStore } from '../../../browser/engine/state-store.mjs'
import { CreatureRankPreviewContainer } from './CreatureRankPreviewContainer'

import type { CreatureRankControls } from './CreatureRankPreviewContainer.types'

const BASE_CONTROLS: CreatureRankControls = {
  rank: 2,
  caption: 'Preview at rank 2',
  selectedView: 'detail',
}

const LABELS = {
  sliderLabel: 'Rank to preview',
  tabsLabel: 'Rank gains view',
  detailLabel: 'Details',
  radarLabel: '5 attributes',
}

it('keeps the preview synchronized with the native rank selection', async () => {
  const source = createStateStore(BASE_CONTROLS)
  const onRankChange = vi.fn()
  const onSelect = vi.fn()
  const player = userEvent.setup()

  render(
    <CreatureRankPreviewContainer
      source={source}
      integrated={false}
      maximumRank={10}
      {...LABELS}
      onRankChange={onRankChange}
      onSelect={onSelect}
      attachView={vi.fn()}
    />,
  )
  await player.tab()
  await player.keyboard('{ArrowRight}')
  await player.click(screen.getByRole('tab', { name: '5 attributes' }))

  expect(onRankChange).toHaveBeenCalledWith(3)
  expect(onSelect).toHaveBeenCalledWith('radar')

  act(() => {
    source.publish({
      rank: 3,
      caption: 'Preview at rank 3',
      selectedView: 'radar',
    })
  })

  expect(screen.getByText('Preview at rank 3')).toBeInTheDocument()
  expect(screen.getByRole('slider')).toHaveValue('3')
  expect(screen.getByRole('tab', { name: '5 attributes' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
})

it('leaves navigation to the surrounding panel when integrated', () => {
  const source = createStateStore(BASE_CONTROLS)

  render(
    <CreatureRankPreviewContainer
      source={source}
      integrated
      maximumRank={10}
      {...LABELS}
      onRankChange={vi.fn()}
      onSelect={vi.fn()}
      attachView={vi.fn()}
    />,
  )

  expect(screen.getByRole('slider', { name: 'Rank to preview' })).toBeVisible()
  expect(screen.queryByRole('tablist')).not.toBeInTheDocument()
})
