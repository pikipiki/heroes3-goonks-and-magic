import { expect, within } from 'storybook/test'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from '../../../components/material/components.mjs'
import { RecruitLine } from './RecruitLine'
import type { Meta, StoryObj } from '@storybook/react-vite'

const PIKEMAN = { id: 0, key: 'core:pikeman', name: 'Piquier', built: true }
const HALBERDIER = {
  id: 1,
  key: 'core:halberdier',
  name: 'Hallebardier',
  built: false,
}
const BASILISK = { id: 106, key: 'core:basilisk', name: 'Basilic', built: true }

const meta = {
  title: 'Recrutement/Ligne des recrues',
  component: RecruitLine,
  args: {
    line: {
      level: 0,
      portrait: PIKEMAN,
      forms: [PIKEMAN, HALBERDIER],
      summoned: false,
      stock: 12,
      nextWeek: '+14',
    },
    lockedLabel: 'Verrouillée',
    portalLabel: 'Portail d’invocation',
  },
  decorators: [
    (Story) => (
      <Table aria-label="Recrues de la semaine">
        <TableHead>
          <TableRow>
            <TableCell scope="col">Créatures</TableCell>
            <TableCell scope="col">En stock</TableCell>
            <TableCell scope="col">Semaine suivante</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          <Story />
        </TableBody>
      </Table>
    ),
  ],
} satisfies Meta<typeof RecruitLine>

export default meta

type Story = StoryObj<typeof meta>

const readLockedLine: Story['play'] = async ({
  args: { lockedLabel },
  canvas,
}) => {
  const recruitRow = canvas.getByRole('row', { name: /Hallebardier/u })

  await expect(within(recruitRow).getByRole('rowheader')).toBeVisible()
  await expect(
    within(recruitRow).getByRole('img', { name: lockedLabel }),
  ).toBeVisible()
  await expect(
    within(recruitRow).getByRole('cell', { name: '12' }),
  ).toBeVisible()
  await expect(
    within(recruitRow).getByRole('cell', { name: '+14' }),
  ).toBeVisible()
}

const readPortalLine: Story['play'] = async ({
  args: { portalLabel },
  canvas,
}) => {
  const recruitRow = canvas.getByRole('row', { name: /Basilic/u })

  await expect(within(recruitRow).getByText(portalLabel)).toBeVisible()
  await expect(
    within(recruitRow).getByRole('cell', { name: '—' }),
  ).toBeVisible()
}

export const EvolutionVerrouillee: Story = { play: readLockedLine }

export const Invocation: Story = {
  args: {
    line: {
      level: 7,
      portrait: BASILISK,
      forms: [BASILISK],
      summoned: true,
      stock: 3,
      nextWeek: '—',
    },
  },
  play: readPortalLine,
}
