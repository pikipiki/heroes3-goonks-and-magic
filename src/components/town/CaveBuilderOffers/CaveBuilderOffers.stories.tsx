import { expect, fn, within } from 'storybook/test'
import { CaveBuilderOffers } from './CaveBuilderOffers'

import type { Meta, StoryObj } from '@storybook/react-vite'
import type { CaveBuilderOffersView } from '../../../browser/cave-builder-view.types.mjs'
import type { Choice } from '../../../browser/cave-builder-page.types.mjs'

const FIRST_NAME = 'Nacre'
const SECOND_NAME = 'Ivoire'
const FIRST_CHOICE: Choice = {
  offerIndex: 0,
  operation: 0,
  selection: 30,
  option: 0,
}
const SECOND_CHOICE: Choice = {
  offerIndex: 1,
  operation: 0,
  selection: 31,
  option: 0,
}
const DEMOLISH_NACRE = /^(Démolir|Demolish) Nacre$/u
const DEMOLISH_IVOIRE = /^(Démolir|Demolish) Ivoire$/u
const REMAINING =
  /^2 (démolitions restantes aujourd’hui|demolitions remaining today)/u

const OFFERS = {
  intro: [{ text: { key: 'caveBuilder.remaining', values: { remaining: 2 } } }],
  buildings: [
    {
      name: FIRST_NAME,
      lines: [],
      actions: [
        {
          choice: FIRST_CHOICE,
          enabled: true,
          label: { key: 'caveBuilder.demolish', values: { name: FIRST_NAME } },
        },
      ],
    },
    {
      name: SECOND_NAME,
      lines: [],
      actions: [
        {
          choice: SECOND_CHOICE,
          enabled: false,
          label: { key: 'caveBuilder.demolish', values: { name: SECOND_NAME } },
        },
      ],
    },
  ],
  actions: [],
} satisfies CaveBuilderOffersView

const RECRUIT_CHOICE: Choice = {
  offerIndex: 0,
  operation: 4,
  selection: 2,
  option: 0,
}

const REBUILD_CHOICE: Choice = {
  offerIndex: 1,
  operation: 2,
  selection: 0,
  option: 0,
}

const RUIN_OFFERS = {
  intro: [{ text: { key: 'caveBuilder.rebuildReady' } }],
  buildings: [],
  actions: [
    {
      choice: RECRUIT_CHOICE,
      enabled: true,
      label: {
        key: 'caveBuilder.ghostRecruitMany',
        values: { count: 2, price: { key: 'caveBuilder.free' } },
      },
    },
    { choice: REBUILD_CHOICE, enabled: true, label: 'Château' },
  ],
} satisfies CaveBuilderOffersView

function translateNative(value: string): string {
  return value
}

const META = {
  title: 'Ville/Offres du Bâtisseur',
  component: CaveBuilderOffers,
  args: {
    view: OFFERS,
    selectedIndex: FIRST_CHOICE.offerIndex,
    translateNative,
    onChoose: fn(),
  },
} satisfies Meta<typeof CaveBuilderOffers>

export default META

type Story = StoryObj<typeof META>

const chooseOffer: Story['play'] = async ({
  args: { onChoose },
  canvas,
  userEvent,
}) => {
  const available = canvas.getByRole('article', { name: FIRST_NAME })
  const unavailable = canvas.getByRole('article', { name: SECOND_NAME })
  const choice = within(available).getByRole('button', { name: DEMOLISH_NACRE })
  const blocked = within(unavailable).getByRole('button', {
    name: DEMOLISH_IVOIRE,
  })

  await userEvent.click(choice)

  await expect(canvas.getByText(REMAINING)).toBeVisible()
  await expect(choice).toHaveAttribute('aria-pressed', 'true')
  await expect(blocked).toBeDisabled()
  await expect(onChoose).toHaveBeenCalledOnce()
  await expect(onChoose).toHaveBeenCalledWith(
    FIRST_CHOICE,
    expect.stringMatching(DEMOLISH_NACRE),
  )
}

export const AvecChoix: Story = { play: chooseOffer }

export const VilleEnRuine: Story = { args: { view: RUIN_OFFERS } }
