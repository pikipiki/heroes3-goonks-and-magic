import { act, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { TemporaryBootStageContainer } from './TemporaryBootStageContainer'

import type { TemporaryBootStageProps } from '../../../components/loading/TemporaryBootStage/TemporaryBootStage.types'
import type { TemporaryBootStageStore } from './TemporaryBootStageContainer.types'

const ENGINE: TemporaryBootStageProps = {
  stepLabel: 'Étape 1 sur 2',
  title: 'Chargement du moteur',
  detail: '',
  note: 'Ce premier chargement peut prendre un moment.',
}

it('keeps the announcement mounted as the startup store advances', () => {
  const unsubscribe = vi.fn()
  const subscribe = vi.fn<TemporaryBootStageStore['subscribe']>()

  subscribe.mockReturnValue(unsubscribe)

  const getSnapshot = vi.fn().mockReturnValue(ENGINE)

  const { unmount } = render(
    <TemporaryBootStageContainer store={{ subscribe, getSnapshot }} />,
  )
  const detail = screen.getByText(ENGINE.note)
  const notify = subscribe.mock.calls[0]?.[0]

  if (!notify) {
    throw new Error('The startup view did not subscribe')
  }

  getSnapshot.mockReturnValue({
    ...ENGINE,
    stepLabel: 'Étape 2 sur 2',
    progressValue: 25,
  })
  act(notify)

  expect(screen.getByText('Étape 2 sur 2')).toBeInTheDocument()
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '25')
  expect(screen.getByText(ENGINE.note)).toBe(detail)

  unmount()

  expect(unsubscribe).toHaveBeenCalledOnce()
})
