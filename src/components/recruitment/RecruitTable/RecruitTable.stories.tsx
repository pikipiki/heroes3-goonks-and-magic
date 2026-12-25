import { expect, within } from 'storybook/test'
import { RecruitTable } from './RecruitTable'
import type { Meta, StoryObj } from '@storybook/react-vite'

const PIKEMAN = { id: 0, key: 'core:pikeman', name: 'Piquier', built: true }
const HALBERDIER = {
  id: 1,
  key: 'core:halberdier',
  name: 'Hallebardier',
  built: false,
}
const BASILISK = {
  id: 106,
  key: 'core:basilisk',
  name: 'Basilic',
  built: true,
}

const meta = {
  title: 'Recrutement/Recrues par niveau',
  component: RecruitTable,
  args: {
    labels: {
      table: 'Recrues par niveau',
      creatures: 'Créatures',
      stock: 'En stock',
      nextWeek: 'Semaine suivante',
      locked: 'Verrouillée',
      portal: 'Portail d’invocation',
    },
    lines: [
      {
        level: 0,
        portrait: PIKEMAN,
        forms: [PIKEMAN, HALBERDIER],
        summoned: false,
        stock: 12,
        nextWeek: '+14',
      },
      {
        level: 7,
        portrait: BASILISK,
        forms: [BASILISK],
        summoned: true,
        stock: 3,
        nextWeek: '—',
      },
    ],
  },
} satisfies Meta<typeof RecruitTable>

export default meta

type Story = StoryObj<typeof meta>

const readLines: Story['play'] = async ({ canvas }) => {
  const pikemen = canvas.getByRole('row', { name: /Hallebardier/u })
  const basilisks = canvas.getByRole('row', { name: /Portail d’invocation/u })

  await expect(
    within(pikemen).getByRole('img', { name: 'Verrouillée' }),
  ).toBeInTheDocument()
  await expect(
    within(pikemen).getByRole('cell', { name: '+14' }),
  ).toBeInTheDocument()
  await expect(
    within(basilisks).queryByRole('img', { name: 'Verrouillée' }),
  ).not.toBeInTheDocument()
  await expect(
    within(basilisks).getByRole('cell', { name: '—' }),
  ).toBeInTheDocument()
}

export const FormeVerrouilleeEtPortail: Story = { play: readLines }
