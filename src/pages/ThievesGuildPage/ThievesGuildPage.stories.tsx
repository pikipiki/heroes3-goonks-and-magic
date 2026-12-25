import { expect, fn, within } from 'storybook/test'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { ThievesGuildPage } from './ThievesGuildPage'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type {
  GuildViewName,
  ThievesGuildScreenState,
  ThievesGuildServices,
} from '../../browser/thieves-guild-view.mjs'

const RANKINGS: ThievesGuildScreenState = {
  guild: {
    primaryIcons: [40, 41, 42, 43],
    players: [
      {
        color: 0,
        hero: 'Orrin',
        heroPortrait: 4,
        creature: 'Angel',
        creatureId: 12,
        personality: 'Warrior',
        primarySkills: [8, 6, 4, 3],
      },
      { color: 1 },
    ],
    rows: [
      { label: 'Towns', ranks: { 0: 1, 1: 2 } },
      { label: 'Heroes', ranks: { 0: 2, 1: 1 } },
      { label: 'Gold', ranks: { 0: 1 } },
    ],
  },
  view: 'rankings',
  color: 0,
  comparison: null,
}
const NO_INTELLIGENCE: ThievesGuildScreenState = {
  guild: {},
  view: 'intelligence',
  color: null,
  comparison: null,
}
const RANKINGS_STATE = createStateStore(RANKINGS)
const ERASE_RADAR = fn<() => void>()

function selectView(view: GuildViewName): void {
  RANKINGS_STATE.publish({ ...RANKINGS_STATE.read(), view })
}

function drawRadar(): () => void {
  return ERASE_RADAR
}

function setupStory(): () => void {
  const language = localeSession.language

  localeSession.language = 'en'
  RANKINGS_STATE.publish(RANKINGS)

  return () => {
    localeSession.language = language
  }
}

const SERVICES: ThievesGuildServices = {
  state: RANKINGS_STATE,
  send: fn(),
  actions: { chooseView: fn(selectView), inspect: fn(), compare: fn() },
  drawRadar,
}
const EMPTY_SERVICES: ThievesGuildServices = {
  ...SERVICES,
  state: createStateStore(NO_INTELLIGENCE),
  actions: { chooseView: fn(), inspect: fn(), compare: fn() },
}

const meta = {
  title: 'Pages/Guilde des voleurs',
  component: ThievesGuildPage,
  args: { services: SERVICES },
  beforeEach: setupStory,
} satisfies Meta<typeof ThievesGuildPage>

export default meta

type Story = StoryObj<typeof meta>

const readRankings: Story['play'] = async ({ canvas }) => {
  const table = canvas.getByRole('table', { name: 'Kingdom rankings' })
  const gold = within(table).getByRole('row', { name: /^Gold/u })

  await expect(
    within(table).getByRole('columnheader', { name: 'Blue' }),
  ).toBeVisible()
  await expect(within(gold).getByLabelText('Unknown')).toHaveTextContent('?')
  await expect(canvas.getByText('? = unknown')).toBeVisible()
}

const readDetails: Story['play'] = async ({ canvas, userEvent }) => {
  await userEvent.click(canvas.getByRole('tab', { name: 'Details' }))

  const panel = await canvas.findByRole('tabpanel', { name: 'Details' })

  await expect(
    canvas.getByRole('tab', { name: 'Details', selected: true }),
  ).toBeVisible()
  await expect(within(panel).getByRole('img', { name: 'Orrin' })).toBeVisible()
  await expect(within(panel).getByRole('img', { name: 'Angel' })).toBeVisible()
  await expect(panel).toHaveTextContent('Personality Warrior')

  const radar = canvas.getByRole('tab', { name: 'Radar', selected: false })

  await userEvent.hover(radar)

  await expect(radar).toBeVisible()
}

const readEmpty: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByText('No intelligence available.')).toBeVisible()
  await expect(
    canvas.getByRole('combobox', { name: 'Kingdom to inspect' }),
  ).toHaveAttribute('aria-disabled', 'true')
}

export const Classements: Story = { play: readRankings }

export const DetailsDuRoyaume: Story = { play: readDetails }

export const RenseignementsIndisponibles: Story = {
  args: { services: EMPTY_SERVICES },
  play: readEmpty,
}
