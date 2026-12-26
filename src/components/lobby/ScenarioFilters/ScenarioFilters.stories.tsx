import { expect, fn, screen } from 'storybook/test'
import { ScenarioFilters } from './ScenarioFilters'
import type { Meta, StoryObj } from '@storybook/react-vite'

const SIZE_LABEL = 'Taille'
const SMALL_MAP = { value: 'S', label: 'S' }

const meta = {
  title: 'Salon/Filtres de scénario',
  component: ScenarioFilters,
  args: {
    title: 'Filtres (1)',
    fields: [
      {
        name: 'size',
        label: SIZE_LABEL,
        value: 'M',
        choices: [SMALL_MAP, { value: 'M', label: 'M' }],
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
} satisfies Meta<typeof ScenarioFilters>

export default meta

type Story = StoryObj<typeof meta>

const changeSizeAndReset: Story['play'] = async ({
  args: { onFilter, onReset, resetLabel, title },
  canvas,
  userEvent,
}) => {
  const reset = canvas.getByRole('button', { name: resetLabel })
  const summary = canvas.getByRole('button', { name: title })

  await userEvent.click(canvas.getByRole('combobox', { name: SIZE_LABEL }))
  await userEvent.click(
    await screen.findByRole('option', { name: SMALL_MAP.label }),
  )

  await expect(onFilter).toHaveBeenCalledWith('size', SMALL_MAP.value)

  await userEvent.click(reset)

  await expect(onReset).toHaveBeenCalledOnce()
  await expect(summary).toHaveFocus()
}

const requestOpen: Story['play'] = async ({
  args: { count, onToggle, title },
  canvas,
  userEvent,
}) => {
  const summary = canvas.getByRole('button', { name: title })

  await expect(summary).toHaveAttribute('aria-expanded', 'false')
  await expect(canvas.queryByRole('combobox')).not.toBeInTheDocument()
  await expect(canvas.getByRole('status')).toHaveTextContent(count)

  await userEvent.click(summary)

  await expect(onToggle).toHaveBeenCalledWith(true)
}

export const TailleEtReinitialisation: Story = { play: changeSizeAndReset }

export const FiltresReplies: Story = {
  args: { open: false, resettable: false },
  play: requestOpen,
}
