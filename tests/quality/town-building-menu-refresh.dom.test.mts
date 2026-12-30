import { within } from 'storybook/test'
import { afterAll, afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { chooseOption, materialField } from './mobile-user-fixtures.mts'
import {
  ControllableImage,
  restoreImageDecode,
  sampleTownState,
} from './town-building-menu-fixtures.mts'
import { openTownMenu } from './town-menu-player-fixtures.mts'

import type { Language } from '../../src/browser/locale-state.mts'
import type { ResizeFixture } from './town-building-menu-refresh.dom.test.types.mts'

let observed: ResizeFixture[]

afterAll(() => restoreImageDecode())

beforeEach(() => {
  observed = []
  ControllableImage.mode = 'complete'
  vi.stubGlobal('Image', ControllableImage)
  vi.stubGlobal(
    'ResizeObserver',
    class {
      declare resize: () => void

      constructor(resize: () => void) {
        this.resize = resize
      }

      observe(target: Element): void {
        observed.push({ target, resize: this.resize })
      }

      disconnect(): void {}
    },
  )
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  installScreenComponents().dispose()
  document.body.replaceChildren()
})

const fort = {
  id: 10,
  key: 'core:fort',
  name: 'Fort',
  description: 'Walls.',
  built: false,
  allowed: true,
  state: 0,
  cost: [],
}

it.each<[Language, string, string, string, string]>([
  [
    'fr',
    'Construits',
    'Aucun bâtiment construit.',
    'Catégorie de bâtiment',
    'Aucun bâtiment dans cette catégorie.',
  ],
  [
    'en',
    'Built',
    'No buildings constructed yet.',
    'Building category',
    'No buildings in this category.',
  ],
])(
  'explains an empty list in %s',
  async (language, built, noneBuilt, filter, noneFound): Promise<void> => {
    const view = await openTownMenu({
      language,
      initialState: sampleTownState({ buildings: [fort] }),
    })

    await view.menu.open()
    await view.player.user.click(
      within(view.body).getByRole('tab', {
        name: new RegExp(`^${built}`, 'u'),
      }),
    )

    expect(within(view.body).getByText(noneBuilt)).toBeTruthy()

    const field = await materialField(filter)

    await chooseOption(field, language === 'fr' ? 'Magie' : 'Magic')

    expect(within(view.body).getByText(noneFound)).toBeTruthy()
  },
)

it('redraws the open menu when the screen changes size', async (): Promise<void> => {
  const view = await openTownMenu({
    initialState: sampleTownState({ buildings: [fort] }),
  })

  expect(observed.map(({ target }) => target)).toEqual([view.app])

  await view.menu.open()

  if (observed[0] === undefined) {
    throw new Error('Missing town resize observation')
  }

  const [{ resize }] = observed

  const rename: (name: string) => void = (name) =>
    view.setState(sampleTownState({ buildings: [{ ...fort, name }] }))

  rename('Rempart')
  view.app.dataset.sheet = 'army'
  resize()

  expect(view.tile('Rempart')).toBeNull()

  view.app.dataset.sheet = 'build'
  resize()

  expect(view.tile('Rempart')).toBeTruthy()

  view.sheet.hidden = true
  rename('Citadelle')
  resize()
  view.sheet.hidden = false

  expect(view.tile('Citadelle')).toBeNull()
})
