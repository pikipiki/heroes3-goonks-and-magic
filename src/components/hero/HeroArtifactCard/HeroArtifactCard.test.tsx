import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { HeroArtifactCard } from './HeroArtifactCard'
import type { HeroArtifactCardProps } from './HeroArtifactCard.types'

const DOCK_LABEL = 'Available artefact actions'
const DETAILS = { title: 'Ring', description: 'Knowledge +2' }

function renderCard(
  controls: HeroArtifactCardProps['view']['controls'],
): HeroArtifactCardProps['actions'] {
  render(<section aria-label={DOCK_LABEL} />)

  const dock = screen.getByRole('region', { name: DOCK_LABEL })
  const actions = {
    move: vi.fn(),
    combine: vi.fn(),
    confirm: vi.fn(),
    cancel: vi.fn(),
  }
  const view = { ...DETAILS, controls }

  render(<HeroArtifactCard view={view} actions={actions} dock={dock} />)

  return actions
}

it('shows the artefact details with no actions during the move', () => {
  renderCard({ kind: 'none' })

  expect(screen.getByRole('heading', { name: DETAILS.title })).toBeVisible()
  expect(screen.getByText(DETAILS.description)).toBeVisible()
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
})

it('places the move and assembly commands in the supplied dock', async () => {
  const user = userEvent.setup()
  const { move, combine } = renderCard({
    kind: 'item',
    moveLabel: 'Move',
    moveDisabled: false,
    combination: { kind: 0, label: 'Assemble', disabled: false },
  })
  const dock = screen.getByRole('region', { name: DOCK_LABEL })

  await user.click(within(dock).getByRole('button', { name: 'Move' }))
  await user.click(within(dock).getByRole('button', { name: 'Assemble' }))

  expect(move).toHaveBeenCalledOnce()
  expect(combine).toHaveBeenCalledOnce()
})

it('omits the combination and disables moving for a read-only artefact', async () => {
  const user = userEvent.setup()
  const { move: moveArtifact } = renderCard({
    kind: 'item',
    moveLabel: 'Move',
    moveDisabled: true,
    combination: null,
  })
  const move = screen.getByRole('button', { name: 'Move' })

  await user.click(move)

  expect(move).toBeDisabled()
  expect(screen.getAllByRole('button')).toHaveLength(1)
  expect(moveArtifact).not.toHaveBeenCalled()
})

it.each([true, false])(
  'only confirms an eligible destination when disabled is %s',
  async (disabled) => {
    const user = userEvent.setup()
    const { confirm, cancel } = renderCard({
      kind: 'move',
      confirmLabel: 'Valider',
      confirmDisabled: disabled,
      cancelLabel: 'Annuler',
    })

    await user.click(screen.getByRole('button', { name: 'Valider' }))
    await user.click(screen.getByRole('button', { name: 'Annuler' }))

    expect(confirm).toHaveBeenCalledTimes(disabled ? 0 : 1)
    expect(cancel).toHaveBeenCalledOnce()
  },
)
