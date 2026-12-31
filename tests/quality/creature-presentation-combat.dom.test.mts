import { userEvent, within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  canvasContext,
  hallDouble,
  mountPresentation,
  pikeman,
  useStyleIterator,
} from './creature-presentation-fixtures.mts'

declare const globalThis: { Image: new () => { decode(): Promise<void> } }

const hall = vi.hoisted(
  (): { current: ReturnType<typeof hallDouble> | null } => {
    globalThis.Image = class QuietImage {
      decode(): Promise<void> {
        return Promise.resolve()
      }
    }

    return { current: null }
  },
)

vi.mock('../../web/recruitment-hall.mjs', () => ({
  createRecruitmentHall: () => hall.current,
}))

const { createCreaturePresentation } =
  await import('../../web/creature-presentation.mjs')

useStyleIterator()
beforeEach(() => {
  canvasContext()
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
  localeSession.language = 'en'
  hall.current = hallDouble()
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const stats = {
  attack: 4,
  defense: 5,
  damageMin: 1,
  damageMax: 3,
  health: 10,
  speed: 4,
}
const veteran = {
  ...pikeman,
  health: 10,
  currentHealth: 7,
  experienceRank: 1,
  experiencePerUnit: 1300,
  experienceRanks: [0, 1, 2].map((rank) => ({
    rank,
    threshold: rank * 1250,
    stats,
  })),
}

it.each([
  [true, 1],
  [false, 0],
])(
  'lists the battle values beside the rank preview when in combat is %s',
  async (inCombat, shown) => {
    const { presentation, panel } = mountPresentation(
      createCreaturePresentation,
    )

    presentation.update({
      mode: 'creature',
      creatureUnit: { ...veteran, inCombat, spellEffects: [{ turns: 1 }] },
    })

    const sheet = within(panel)
    const unnamedSpells = sheet.queryAllByText(/· 1 rounds/u)

    await userEvent.click(sheet.getByRole('tab', { name: 'Troop experience' }))

    expect(unnamedSpells).toHaveLength(shown)
    expect(sheet.getByRole('slider')).toBeTruthy()
    expect(sheet.queryAllByText('7/10')).toHaveLength(shown)
  },
)

it('starts a new picture when the previous one was emptied', () => {
  const { presentation, panel } = mountPresentation(createCreaturePresentation)

  const picture = () =>
    within(panel).getByLabelText<HTMLCanvasElement>(/^Animated/u)

  presentation.update({ mode: 'creature', creatureUnit: pikeman })
  picture().width = 0
  presentation.update({
    mode: 'creature',
    creatureUnit: { ...pikeman, count: 13 },
  })

  expect(picture().width).toBe(300)
})
