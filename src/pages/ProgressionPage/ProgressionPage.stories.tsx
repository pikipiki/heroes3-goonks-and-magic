import { useState } from 'react'
import { expect, fn, waitFor, within } from 'storybook/test'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { getLanguage } from '../../browser/locale-state.mjs'
import { readMessage } from '../../i18n/messages'
import { Box } from '../../components/material/components.mjs'
import { ProgressionPage } from './ProgressionPage'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type { ProgressionChoice } from '../../browser/engine/progression-schema.mjs'
import type { CareerDescription } from '../../browser/progression-choices.mjs'
import type { ProgressionScreenState } from '../../browser/progression-session.types.mjs'
import type { ProgressionPageProps } from './ProgressionPage.types'

const TITLE_ID = 'progression-title'
const TOWER_TITLE = 'Emerald Tower'
const PRICE = 'Pay 3000 gold'
const OFFER = 'Vitality'
const CAREER_NAME = 'Fighter'
const FIRST_FAMILY = 1

const TOWER: ProgressionScreenState = {
  dialog: {
    progression: 'tower',
    queryId: 9,
    title: TOWER_TITLE,
    lines: [PRICE],
    choices: [
      {
        label: 'Alpha\nVitality',
        familyId: FIRST_FAMILY,
        familyName: 'Alpha',
        selectable: true,
        selected: true,
      },
      {
        label: 'Beta\nPower',
        familyId: 2,
        familyName: 'Beta',
        selectable: true,
        selected: false,
      },
    ],
  },
  family: FIRST_FAMILY,
  requested: null,
  confirming: false,
  query: '5:9',
}

const CAREER: ProgressionScreenState = {
  ...TOWER,
  dialog: {
    ...TOWER.dialog,
    progression: 'commander-career',
    choices: [{ label: CAREER_NAME, selectable: true, selected: true }],
  },
  family: null,
}

const WAITING: ProgressionScreenState = {
  ...TOWER,
  family: 2,
  requested: 1,
}

const CAREER_EFFECTS = {
  modifiers: 'Attack +20%',
  growing: 'Damage',
  unique: '',
}

function describeChoice({
  label,
  familyId,
}: ProgressionChoice): CareerDescription {
  const effects = familyId === undefined ? CAREER_EFFECTS : null

  return { name: label, effects }
}

function ProgressionDialog({
  services: { state, actions, describe, paintIcon },
}: ProgressionPageProps): ReactElement {
  const [snapshot] = useState(() => createStateStore(state.read()))

  return (
    <Box component="dialog" open aria-labelledby={TITLE_ID}>
      <ProgressionPage
        services={{ state: snapshot, actions, describe, paintIcon }}
      />
    </Box>
  )
}

const meta = {
  title: 'Pages/Progression',
  component: ProgressionPage,
  render: ProgressionDialog,
  args: {
    services: {
      state: createStateStore(TOWER),
      actions: {
        choose: fn(),
        chooseFamily: fn(),
        confirm: fn(),
        cancel: fn(),
      },
      describe: describeChoice,
      paintIcon: fn(),
    },
  },
} satisfies Meta<typeof ProgressionPage>

export default meta

type Story = StoryObj<typeof meta>

const purchaseOffer: Story['play'] = async ({
  args: {
    services: {
      actions: { choose, confirm },
    },
  },
  canvas,
  userEvent,
}) => {
  const language = getLanguage()
  const rules = readMessage('progression.rules', language)
  const purchase = readMessage('progression.buy', language)
  const dialog = canvas.getByRole('dialog', { name: TOWER_TITLE })
  const disclosure = within(dialog).getByRole('button', { name: rules })
  const offer = within(dialog).getByRole('button', {
    name: new RegExp('^' + OFFER, 'u'),
  })

  await expect(disclosure).toHaveAttribute('aria-expanded', 'false')

  await userEvent.click(disclosure)

  await expect(disclosure).toHaveAttribute('aria-expanded', 'true')
  await waitFor(() => expect(within(dialog).getByText(PRICE)).toBeVisible())

  await userEvent.click(offer)
  await userEvent.click(within(dialog).getByRole('button', { name: purchase }))

  await expect(choose).toHaveBeenCalledOnce()
  await expect(choose).toHaveBeenCalledWith(0)
  await expect(confirm).toHaveBeenCalledOnce()
}

const confirmCareer: Story['play'] = async ({
  args: {
    services: {
      actions: { confirm },
    },
  },
  canvas,
  userEvent,
}) => {
  const language = getLanguage()
  const title = readMessage('progression.career', language)
  const confirmLabel = readMessage('progression.confirmCareer', language)
  const rules = readMessage('progression.rules', language)
  const dialog = canvas.getByRole('dialog', { name: title })
  const choice = within(dialog).getByRole('button', {
    name: new RegExp('^' + CAREER_NAME, 'u'),
  })

  await expect(choice).toHaveAttribute('aria-pressed', 'true')
  await expect(
    within(dialog).queryByRole('button', { name: rules }),
  ).not.toBeInTheDocument()

  await userEvent.click(
    within(dialog).getByRole('button', { name: confirmLabel }),
  )

  await expect(confirm).toHaveBeenCalledOnce()
}

const waitForFamily: Story['play'] = async ({ canvas }) => {
  const language = getLanguage()
  const waiting = readMessage('progression.waiting', language)
  const purchase = readMessage('progression.buy', language)
  const dialog = canvas.getByRole('dialog', { name: TOWER_TITLE })

  await expect(within(dialog).getByText(waiting)).toBeVisible()
  await expect(
    within(dialog).getByRole('button', { name: purchase }),
  ).toBeDisabled()
}

export const TourEtCout: Story = { play: purchaseOffer }

export const CarriereDuCommandant: Story = {
  args: {
    services: { ...meta.args.services, state: createStateStore(CAREER) },
  },
  play: confirmCareer,
}

export const FamilleEnAttente: Story = {
  args: {
    services: { ...meta.args.services, state: createStateStore(WAITING) },
  },
  play: waitForFamily,
}
