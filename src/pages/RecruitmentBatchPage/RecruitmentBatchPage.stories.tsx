import { useState } from 'react'
import { expect, fn } from 'storybook/test'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { Box } from '../../components/material/components.mjs'
import { RecruitmentBatchPage } from './RecruitmentBatchPage'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type {
  BatchScreenState,
  RecruitmentBatchServices,
} from '../../browser/recruitment-batch.mjs'
import type { RecruitedUnit } from '../../browser/recruitment-batch-rows.types.mjs'

const PIKEMAN = {
  id: 1,
  key: 'core:pikeman',
  name: 'Pikeman',
  icon: '',
}
const ARCHER = { id: 4, key: 'core:archer', name: 'Archer', icon: '' }

const QUESTION: BatchScreenState = {
  step: 'question',
  rows: [
    { level: 0, count: 5, unit: PIKEMAN },
    { level: 1, count: 1, unit: ARCHER },
  ],
}
const REPORT: BatchScreenState = {
  step: 'result',
  rows: [
    { level: 0, count: 2, unit: PIKEMAN, recruited: 3 },
    { level: 1, count: 0, unit: ARCHER, recruited: 1 },
  ],
}
const QUESTION_STATE = createStateStore(QUESTION)
const REPORT_STATE = createStateStore(REPORT)

function RecruitmentBatchInSheet({
  state,
  pictureOf,
  confirm,
  close,
}: Omit<RecruitmentBatchServices, 'sheet'>): ReactElement {
  const [sheet, setSheet] = useState<HTMLDivElement | null>(null)

  return (
    <Box className="mobile-sheet" ref={setSheet}>
      {sheet && (
        <RecruitmentBatchPage
          services={{ state, sheet, pictureOf, confirm, close }}
        />
      )}
    </Box>
  )
}

function pictureOf({ icon }: RecruitedUnit): string {
  return icon
}

function confirmRecruitment(): void {
  QUESTION_STATE.publish({ ...QUESTION, step: 'waiting' })
}

function setupStory(): () => void {
  const language = localeSession.language

  localeSession.language = 'en'
  QUESTION_STATE.publish(QUESTION)
  REPORT_STATE.publish(REPORT)

  return () => {
    localeSession.language = language
  }
}

const meta = {
  title: 'Pages/Recrutement groupé',
  component: RecruitmentBatchInSheet,
  subcomponents: { RecruitmentBatchPage },
  args: {
    state: QUESTION_STATE,
    pictureOf,
    confirm: fn(confirmRecruitment),
    close: fn(),
  },
  beforeEach: setupStory,
} satisfies Meta<typeof RecruitmentBatchInSheet>

export default meta

type Story = StoryObj<typeof meta>

const confirmBatch: Story['play'] = async ({
  args: { confirm },
  canvas,
  userEvent,
}) => {
  await expect(canvas.getByText('5 available')).toBeVisible()
  await expect(canvas.getByText('1 available')).toBeVisible()
  await userEvent.click(canvas.getByRole('button', { name: 'Recruit all' }))

  await expect(confirm).toHaveBeenCalledOnce()
  await expect(
    canvas.getByRole('button', { name: 'Recruiting…' }),
  ).toBeDisabled()
  await expect(canvas.getByRole('button', { name: 'Cancel' })).toBeEnabled()
}

const readReport: Story['play'] = async ({
  args: { close },
  canvas,
  userEvent,
}) => {
  await expect(canvas.getByRole('status')).toBeVisible()
  await expect(canvas.getByText('3 recruited · 2 available')).toBeVisible()
  await expect(canvas.getByText('1 recruited · 0 available')).toBeVisible()
  await userEvent.click(canvas.getByRole('button', { name: 'Back' }))

  await expect(close).toHaveBeenCalledOnce()
}

export const ConfirmationEtAttente: Story = { play: confirmBatch }

export const BilanDuRecrutement: Story = {
  args: { state: REPORT_STATE },
  play: readReport,
}
