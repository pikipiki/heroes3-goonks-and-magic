import React, { useState } from 'react'
import { expect, fn, waitFor, within } from 'storybook/test'
import { Typography } from '../../../src/components/material/components.mjs'
import {
  ConfirmDialog,
  HeroesButton,
} from '../../../src/components/game/heroes-kit.mts'

import type { ReactElement } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ConfirmStoryArgs } from './confirm-dialog.stories.types.ts'

function RecruitmentConfirmation({
  labels,
  onConfirm,
}: ConfirmStoryArgs): ReactElement {
  const [open, setOpen] = useState(false)
  const dismiss = () => setOpen(false)

  return (
    <>
      <HeroesButton tone="primary" onClick={() => setOpen(true)}>
        {labels.open}
      </HeroesButton>
      <ConfirmDialog
        open={open}
        title={labels.title}
        cancelLabel={labels.cancel}
        confirmLabel={labels.confirm}
        onClose={dismiss}
        onConfirm={() => {
          onConfirm()
          dismiss()
        }}
      >
        <Typography>{labels.description}</Typography>
      </ConfirmDialog>
    </>
  )
}

export default {
  title: 'Recrutement/Confirmation',
  component: ConfirmDialog,
  render: (argumentsList) => <RecruitmentConfirmation {...argumentsList} />,
} satisfies Omit<Meta<ConfirmStoryArgs>, 'component'> & {
  component: typeof ConfirmDialog
}

async function exerciseDialog({
  args,
  canvasElement,
  userEvent,
}: Parameters<
  NonNullable<StoryObj<ConfirmStoryArgs>['play']>
>[0]): Promise<void> {
  const canvas = within(canvasElement)
  const body = within(canvasElement.ownerDocument.body)
  const trigger = canvas.getByRole('button', { name: args.labels.open })

  await userEvent.click(trigger)
  const dialog = within(
    await body.findByRole('dialog', { name: args.labels.title }),
  )
  await userEvent.click(
    dialog.getByRole('button', { name: args.labels.cancel }),
  )
  await waitFor(() =>
    expect(
      body.queryByRole('dialog', { hidden: true }),
    ).not.toBeInTheDocument(),
  )
  await expect(args.onConfirm).not.toHaveBeenCalled()

  await userEvent.click(trigger)
  const reopened = within(
    await body.findByRole('dialog', { name: args.labels.title }),
  )
  await userEvent.click(
    reopened.getByRole('button', { name: args.labels.confirm }),
  )
  await expect(args.onConfirm).toHaveBeenCalledOnce()
  await waitFor(() =>
    expect(
      body.queryByRole('dialog', { hidden: true }),
    ).not.toBeInTheDocument(),
  )
  await expect(trigger).toHaveFocus()
}

export const ConfirmerLeRecrutement: StoryObj<ConfirmStoryArgs> = {
  args: {
    onConfirm: fn<() => void>(),
    labels: {
      open: 'Recruter',
      title: 'Confirmer le recrutement',
      description: 'Recruter quatre créatures.',
      cancel: 'Retour',
      confirm: 'Confirmer',
    },
  },
  play: exerciseDialog,
}

export const ConfirmRecruitment: StoryObj<ConfirmStoryArgs> = {
  args: {
    onConfirm: fn<() => void>(),
    labels: {
      open: 'Recruit',
      title: 'Confirm recruitment',
      description: 'Recruit four creatures.',
      cancel: 'Back',
      confirm: 'Confirm',
    },
  },
  play: exerciseDialog,
}
