import { expect, fn, screen, within } from 'storybook/test'
import { Dialog } from '../../../components/material/components.mjs'
import { DialogHeader } from './DialogHeader'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type { DialogHeaderProps } from './DialogHeader.types'

const RESULT_TITLE = 'Résultat du combat'

function ResultDialog({
  title,
  titleId,
  closeLabel,
  closeDisabled,
  onClose,
}: DialogHeaderProps): ReactElement {
  return (
    <Dialog open aria-labelledby={titleId}>
      <DialogHeader
        title={title}
        titleId={titleId}
        closeLabel={closeLabel}
        closeDisabled={closeDisabled ?? false}
        onClose={onClose}
      />
    </Dialog>
  )
}

const meta = {
  title: 'Mise en page/En-tête de dialogue',
  component: DialogHeader,
  render: ResultDialog,
  args: {
    title: RESULT_TITLE,
    titleId: 'battle-result-title',
    closeLabel: 'Fermer le résultat',
    onClose: fn(),
  },
} satisfies Meta<typeof DialogHeader>

export default meta

type Story = StoryObj<typeof meta>

const closeResult: Story['play'] = async ({
  args: { closeLabel, onClose },
  userEvent,
}) => {
  const dialog = await screen.findByRole('dialog', { name: RESULT_TITLE })

  await userEvent.click(
    within(dialog).getByRole('button', { name: closeLabel }),
  )

  await expect(onClose).toHaveBeenCalledOnce()
}

const checkDisabledClose: Story['play'] = async ({ args: { closeLabel } }) => {
  const dialog = await screen.findByRole('dialog', { name: RESULT_TITLE })

  await expect(
    within(dialog).getByRole('button', { name: closeLabel }),
  ).toBeDisabled()
}

export const Fermeture: Story = { play: closeResult }

export const FermetureIndisponible: Story = {
  args: { closeDisabled: true },
  play: checkDisabledClose,
}
