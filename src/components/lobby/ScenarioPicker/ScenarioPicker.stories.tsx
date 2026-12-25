import { expect, fn, screen } from 'storybook/test'
import { ScenarioTile } from '../ScenarioTile/ScenarioTile'
import { ScenarioPicker } from './ScenarioPicker'
import type { Meta, StoryObj } from '@storybook/react-vite'

const ANY_VALUE = { value: '', label: 'Indifférent' }
const DRAGON_PASS = {
  index: 0,
  name: 'Dragon Pass',
  title: 'Le défilé du dragon',
  details: 'XL · 5 joueurs · 1 humain · 4 ordinateurs · Faction au choix',
  seats: {},
}
const RIVER = {
  index: 1,
  name: 'The River of Dreams',
  title: 'La rivière des songes',
  details: 'M · 2 joueurs · 1 humain · 1 ordinateur · Faction imposée',
  seats: {},
}

const meta = {
  title: 'Salon/Choix de la carte',
  component: ScenarioPicker,
  args: {
    open: true,
    container: document.body,
    labels: { title: 'Carte d’aventure', close: 'Fermer', back: 'Retour' },
    search: {
      label: 'Rechercher',
      field: 'Rechercher des choix',
      hint: 'Rechercher…',
      value: '',
      onChange: fn(),
    },
    filters: {
      title: 'Filtres (1)',
      fields: [
        {
          name: 'size',
          label: 'Taille',
          value: 'M',
          choices: [ANY_VALUE, { value: 'M', label: 'M' }],
        },
        {
          name: 'faction',
          label: 'Faction',
          value: '',
          choices: [ANY_VALUE, { value: 'fixed', label: 'Imposée' }],
        },
      ],
      count: '2 cartes',
      resetLabel: 'Réinitialiser',
      resettable: true,
      open: true,
      onToggle: fn(),
      onFilter: fn(),
      onReset: fn(),
    },
    emptyMessage: null,
    children: [
      <ScenarioTile
        key={DRAGON_PASS.index}
        scenario={DRAGON_PASS}
        preview={{ status: 'missing' }}
        description="Aperçu indisponible"
        onChoose={fn()}
      />,
      <ScenarioTile
        key={RIVER.index}
        scenario={RIVER}
        preview={null}
        description=""
        onChoose={fn()}
      />,
    ],
    onClose: fn(),
  },
} satisfies Meta<typeof ScenarioPicker>

export default meta

type Story = StoryObj<typeof meta>

const chooseFixedFaction: Story['play'] = async ({
  args: { filters },
  userEvent,
}) => {
  await userEvent.click(screen.getByRole('combobox', { name: 'Faction' }))
  await userEvent.click(await screen.findByRole('option', { name: 'Imposée' }))

  await expect(filters.onFilter).toHaveBeenCalledWith('faction', 'fixed')
}

export const Filtres: Story = { play: chooseFixedFaction }

export const AucuneCarte: Story = {
  args: {
    children: null,
    emptyMessage: 'Aucune carte ne correspond à ces filtres.',
  },
}
