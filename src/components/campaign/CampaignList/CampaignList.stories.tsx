import type { ComponentProps } from 'react'
import { expect, fn, within } from 'storybook/test'
import { CampaignList } from './CampaignList'

type CampaignListArgs = ComponentProps<typeof CampaignList>

interface PlayContext {
  readonly args: CampaignListArgs
  readonly canvasElement: HTMLElement
  readonly userEvent: { click: (element: Element) => Promise<void> }
}

const campaigns = [
  { index: 0, name: 'Long Live the Queen' },
  { index: 1, name: 'Song for the Father' },
  { index: 2, name: 'In the Wake of Gods' },
]

export default {
  title: 'Campagnes/Liste',
  component: CampaignList,
  args: {
    label: 'Campagnes disponibles',
    emptyMessage: 'Aucune campagne compatible n’est installée.',
    campaigns,
    onChoose: fn(),
  },
}

export const Disponibles = {
  async play({ args, canvasElement, userEvent }: PlayContext) {
    const canvas = within(canvasElement)
    await userEvent.click(
      canvas.getByRole('button', { name: 'Song for the Father' }),
    )
    await expect(args.onChoose).toHaveBeenCalledWith(campaigns[1])
  },
}

export const Vide = {
  args: { campaigns: [] },
  async play({ args, canvasElement }: PlayContext) {
    await expect(
      within(canvasElement).getByText(args.emptyMessage),
    ).toBeVisible()
  },
}
