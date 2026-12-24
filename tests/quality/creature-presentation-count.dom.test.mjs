import { within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import {
  canvasContext,
  hallDouble,
  mountPresentation,
  pikeman,
  useStyleIterator,
} from './creature-presentation-fixtures.mjs'

vi.hoisted(() => {
  globalThis.Image = class QuietImage {
    decode() {
      return Promise.resolve()
    }
  }
})
vi.mock('../../web/recruitment-families.mjs', () => ({
  createRecruitmentHall: () => hallDouble(),
}))
vi.mock('../../web/creature-portraits.mjs', () => ({
  creaturePortrait: () => '<i></i>',
}))

const { createCreaturePresentation } =
  await import('../../web/creature-presentation.mjs')

useStyleIterator()
beforeEach(() => {
  canvasContext()
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  localeSession.language = 'en'
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const mount = () => mountPresentation(createCreaturePresentation)
const creatureState = (creatureUnit, extra = {}) => ({
  mode: 'creature',
  creatureUnit,
  ...extra,
})
const area = (view) => within(view.panel)
const title = (view) => area(view).getByRole('heading', { level: 2 })

it.each([
  ['fr', 1],
  ['en', 123456],
])('counts a troop without upgrades in %s', (language, count) => {
  localeSession.language = language
  const view = mount()
  view.presentation.update(creatureState({ ...pikeman, count }))
  expect(title(view).textContent).toBe(`Pikeman <A> × ${count}`)
  view.presentation.update(creatureState({ ...pikeman, count: count + 1 }))
  expect(title(view).textContent).toBe(`Pikeman <A> × ${count + 1}`)
})

it('keeps the name alone when there is no troop or upgrades repeat it', () => {
  const view = mount()
  view.presentation.update(creatureState({ ...pikeman, count: 0 }))
  expect(title(view).textContent).toBe('Pikeman <A>')
  const upgrade = { id: 2, name: 'Halberdier', cost: [], affordable: true }
  view.presentation.update(
    creatureState(pikeman, { creatureUpgrades: [upgrade] }),
  )
  expect(title(view).textContent).toBe('Pikeman <A>')
  expect(area(view).getByText('Halberdier × 12')).toBeTruthy()
})
