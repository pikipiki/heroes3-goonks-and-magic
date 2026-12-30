import {
  uninstrumentedUserEvent as userEvent,
  waitFor,
  within,
} from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  canvasContext,
  hallDouble,
  mountPresentation,
  pikeman,
  useStyleIterator,
} from './creature-presentation-fixtures.mjs'

vi.mock('../../web/recruitment-hall.mjs', () => ({
  createRecruitmentHall: () => hallDouble(),
}))
vi.mock('../../web/creature-portraits.mjs', () => ({
  creaturePortrait: () => '',
}))

useStyleIterator()

afterEach(() => {
  installScreenComponents().dispose()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('keeps the active creature description when clicking its tab or its text', async () => {
  canvasContext()
  vi.stubGlobal(
    'Image',
    class QuietImage {
      decode(): Promise<void> {
        return Promise.resolve()
      }
    },
  )

  const { createCreaturePresentation } =
    await import('../../web/creature-presentation.mjs')
  const view = mountPresentation(createCreaturePresentation)
  const description = 'A trained pikeman protects the front line.'

  view.presentation.update({
    mode: 'creature',
    creatureUnit: {
      ...pikeman,
      description,
      experienceRank: 4,
      experienceEnabled: true,
      experiencePerUnit: 80,
    },
  })

  const scoped = within(view.panel)
  const tab = scoped.getByRole('tab', { name: 'Description', selected: true })
  const panel = scoped.getByRole('tabpanel', { name: 'Description' })
  const content = within(panel).getByText(description)

  await userEvent.click(tab)

  expect(within(panel).getByText(description)).toBe(content)

  await userEvent.click(content)

  expect(within(panel).getByText(description)).toBe(content)
  expect(scoped.getByRole('tab', { name: 'Description', selected: true })).toBe(
    tab,
  )

  view.presentation.update({ mode: 'map' })
  view.root.remove()
  await waitFor(() => expect(tab.isConnected).toBe(false))
})
