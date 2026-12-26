import { expect, fn, screen, within } from 'storybook/test'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { WeeklyRecruitsPage } from './WeeklyRecruitsPage'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type {
  WeeklyRecruitsScreenState,
  WeeklyRecruitsServices,
} from '../../browser/weekly-recruits.mjs'

const PIKEMAN = { id: 0, key: 'core:pikeman', name: 'Pikeman', built: true }
const HALBERDIER = {
  id: 1,
  key: 'core:halberdier',
  name: 'Halberdier',
  built: false,
}
const CENTAUR = { id: 14, key: 'core:centaur', name: 'Centaur', built: true }

const CASTLE = {
  id: 1,
  name: 'Castle',
  weeklyRecruits: [{ count: 5, growth: 14, forms: [PIKEMAN, HALBERDIER] }],
}
const RAMPART = {
  id: 2,
  name: 'Rampart',
  weeklyRecruits: [{ count: 3, summoned: true, forms: [CENTAUR] }],
}
const TWO_TOWNS: WeeklyRecruitsScreenState = {
  recruits: {
    weeklyRecruitsReady: true,
    monsterWeekDetails: 'Week of the <Archangel>',
    towns: [CASTLE, RAMPART],
  },
  daysLeft: 5,
  townId: CASTLE.id,
}
const LOADING: WeeklyRecruitsScreenState = {
  recruits: {},
  daysLeft: 0,
  townId: undefined,
}
const EMPTY: WeeklyRecruitsScreenState = {
  recruits: { weeklyRecruitsReady: true, monsterWeekDetails: 'Calm week' },
  daysLeft: 0,
  townId: undefined,
}
const TOWNS_STATE = createStateStore(TWO_TOWNS)

function selectTown(townId: number): void {
  TOWNS_STATE.publish({ ...TOWNS_STATE.read(), townId })
}

function setupStory(): () => void {
  const language = localeSession.language

  localeSession.language = 'en'
  TOWNS_STATE.publish(TWO_TOWNS)

  return () => {
    localeSession.language = language
  }
}

const SERVICES: WeeklyRecruitsServices = {
  state: TOWNS_STATE,
  chooseTown: fn(selectTown),
}
const LOADING_SERVICES: WeeklyRecruitsServices = {
  state: createStateStore(LOADING),
  chooseTown: fn(),
}
const EMPTY_SERVICES: WeeklyRecruitsServices = {
  state: createStateStore(EMPTY),
  chooseTown: fn(),
}

const meta = {
  title: 'Pages/Recrues de la semaine',
  component: WeeklyRecruitsPage,
  args: { services: SERVICES },
  beforeEach: setupStory,
} satisfies Meta<typeof WeeklyRecruitsPage>

export default meta

type Story = StoryObj<typeof meta>

const chooseRampart: Story['play'] = async ({
  args: {
    services: { chooseTown },
  },
  canvas,
  userEvent,
}) => {
  const table = canvas.getByRole('table', { name: 'Recruits by level' })
  const pikemen = within(table).getByRole('row', { name: /Pikeman/u })
  const town = canvas.getByRole('combobox', { name: 'Town' })

  await expect(within(pikemen).getByRole('cell', { name: '5' })).toBeVisible()
  await expect(within(pikemen).getByRole('cell', { name: '+14' })).toBeVisible()
  await expect(
    within(pikemen).getByRole('img', { name: 'Locked' }),
  ).toBeVisible()
  await userEvent.click(town)
  await userEvent.click(
    await screen.findByRole('option', { name: RAMPART.name }),
  )

  await expect(chooseTown).toHaveBeenCalledWith(RAMPART.id)
  await expect(
    canvas.getByRole('row', { name: /Centaur.*Summoning portal/u }),
  ).toBeVisible()
  await expect(canvas.queryByRole('row', { name: /Pikeman/u })).toBeNull()
  await expect(town).toHaveFocus()
}

const readLoading: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByRole('status')).toHaveTextContent(
    'Loading recruits…',
  )
}

const readEmpty: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByText('Calm week')).toBeVisible()
  await expect(canvas.getByText('No towns under your control.')).toBeVisible()
  await expect(canvas.queryByRole('combobox', { name: 'Town' })).toBeNull()
}

export const ChoixDeLaVille: Story = { play: chooseRampart }

export const Chargement: Story = {
  args: { services: LOADING_SERVICES },
  play: readLoading,
}

export const AucuneVille: Story = {
  args: { services: EMPTY_SERVICES },
  play: readEmpty,
}
