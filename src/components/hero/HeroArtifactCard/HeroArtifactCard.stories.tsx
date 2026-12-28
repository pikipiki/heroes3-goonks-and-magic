import { useState } from 'react'
import { expect, fn, within } from 'storybook/test'
import { HeroArtifactCard } from './HeroArtifactCard'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactNode } from 'react'
import type { HeroArtifactCardProps } from './HeroArtifactCard.types'

const DOCK_LABEL = 'Commandes de l’artefact'
const DETAILS = { title: 'Anneau', description: 'Connaissance +2' }
const ACTIONS: HeroArtifactCardProps['actions'] = {
  move: fn(),
  combine: fn(),
  confirm: fn(),
  cancel: fn(),
}

function StoryCard({
  view,
  actions,
}: Pick<HeroArtifactCardProps, 'view' | 'actions'>): ReactNode {
  const [dock, setDock] = useState<HTMLElement | null>(null)

  return (
    <>
      <section className="hero-artifact-detail" aria-live="polite">
        {dock && <HeroArtifactCard view={view} actions={actions} dock={dock} />}
      </section>
      <section
        ref={setDock}
        className="hero-artifact-actions ui-action-dock"
        aria-label={DOCK_LABEL}
      />
    </>
  )
}

const meta = {
  title: 'Héros/Détail d’artefact',
  component: StoryCard,
  args: { view: { ...DETAILS, controls: { kind: 'none' } }, actions: ACTIONS },
} satisfies Meta<typeof StoryCard>

export default meta
type Story = StoryObj<typeof meta>

const verifyMove: Story['play'] = async ({
  args: { actions },
  canvas,
  userEvent,
}) => {
  const dock = canvas.getByRole('region', { name: DOCK_LABEL })

  await userEvent.click(within(dock).getByRole('button', { name: 'Déplacer' }))

  await expect(actions.move).toHaveBeenCalledOnce()
}

export const Lecture: Story = {}

export const ActionsDisponibles: Story = {
  args: {
    view: {
      ...DETAILS,
      controls: {
        kind: 'item',
        moveLabel: 'Déplacer',
        moveDisabled: false,
        combination: { kind: 0, label: 'Assembler', disabled: false },
      },
    },
  },
  play: verifyMove,
}

export const DestinationBloquee: Story = {
  args: {
    view: {
      title: 'Déplacement : Anneau',
      description:
        'Choisis un emplacement en surbrillance, puis valide le déplacement.',
      controls: {
        kind: 'move',
        confirmLabel: 'Valider',
        confirmDisabled: true,
        cancelLabel: 'Annuler',
      },
    },
  },
}
