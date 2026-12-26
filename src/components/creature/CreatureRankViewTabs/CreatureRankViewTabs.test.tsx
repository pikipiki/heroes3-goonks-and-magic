import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { CreatureRankViewTabs } from './CreatureRankViewTabs'

it('reports the radar selection while keeping the controlled value', async () => {
  const onSelect = vi.fn()
  const user = userEvent.setup()

  render(
    <CreatureRankViewTabs
      integrated={false}
      selectedView="detail"
      label="Vue des gains de rang"
      detailLabel="Détail"
      radarLabel="5 forces"
      onSelect={onSelect}
    />,
  )
  await user.click(screen.getByRole('tab', { name: '5 forces' }))

  expect(
    screen.getByRole('tablist', { name: 'Vue des gains de rang' }),
  ).toBeInTheDocument()
  expect(screen.getByRole('tab', { name: 'Détail' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  expect(screen.getByRole('tab', { name: '5 forces' })).toHaveAttribute(
    'aria-selected',
    'false',
  )
  expect(onSelect).toHaveBeenCalledOnce()
  expect(onSelect).toHaveBeenCalledWith('radar')
})

it('reports the detail selection while keeping the controlled value', async () => {
  const onSelect = vi.fn()
  const user = userEvent.setup()

  render(
    <CreatureRankViewTabs
      integrated={false}
      selectedView="radar"
      label="Vue des gains de rang"
      detailLabel="Détail"
      radarLabel="5 forces"
      onSelect={onSelect}
    />,
  )
  await user.click(screen.getByRole('tab', { name: 'Détail' }))

  expect(screen.getByRole('tab', { name: 'Détail' })).toHaveAttribute(
    'aria-selected',
    'false',
  )
  expect(screen.getByRole('tab', { name: '5 forces' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  expect(onSelect).toHaveBeenCalledOnce()
  expect(onSelect).toHaveBeenCalledWith('detail')
})

it('renders no tabs when integrated', () => {
  const onSelect = vi.fn()

  render(
    <CreatureRankViewTabs
      integrated
      selectedView="detail"
      label="Vue des gains de rang"
      detailLabel="Détail"
      radarLabel="5 forces"
      onSelect={onSelect}
    />,
  )

  expect(screen.queryByRole('tablist')).not.toBeInTheDocument()
  expect(screen.queryByRole('tab')).not.toBeInTheDocument()
  expect(onSelect).not.toHaveBeenCalled()
})
