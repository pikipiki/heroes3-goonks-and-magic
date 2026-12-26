import { useState } from 'react'
import { expect, fn } from 'storybook/test'
import { SearchField } from './SearchField'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type { SearchFieldProps } from './SearchField.types'

function ScenarioSearch({
  label,
  field,
  hint,
  value,
  onChange,
}: SearchFieldProps): ReactElement {
  const [query, setQuery] = useState(value)

  function changeQuery(next: string): void {
    setQuery(next)
    onChange(next)
  }

  return (
    <SearchField
      label={label}
      field={field}
      hint={hint}
      value={query}
      onChange={changeQuery}
    />
  )
}

const meta = {
  title: 'Préparation/Champ de recherche',
  component: SearchField,
  render: ScenarioSearch,
  args: {
    label: 'Rechercher',
    field: 'Rechercher un scénario',
    hint: 'Nom du scénario',
    value: '',
    onChange: fn(),
  },
} satisfies Meta<typeof SearchField>

export default meta

type Story = StoryObj<typeof meta>

const searchScenario: Story['play'] = async ({
  args: { field, onChange },
  canvas,
  userEvent,
}) => {
  const search = canvas.getByRole('searchbox', { name: field })

  await userEvent.type(search, 'Goonk')

  await expect(search).toHaveValue('Goonk')
  await expect(onChange).toHaveBeenLastCalledWith('Goonk')

  await userEvent.clear(search)

  await expect(onChange).toHaveBeenLastCalledWith('')
}

export const FiltreDeScenario: Story = { play: searchScenario }
