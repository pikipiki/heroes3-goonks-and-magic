import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { screen } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'
import { materialField, readOptions } from './mobile-user-fixtures.mjs'

const campaignScenario = {
  name: 'Castle',
  selected: 0,
  scenarioName: 'Dragon Pass',
  scenarioDescription: '',
  difficulty: 1,
  canStart: true,
  scenarios: [
    { id: 0, name: 'Dragon Pass', available: true, completed: true },
    { id: 1, name: 'Tower', available: false },
    { id: 2, name: 'map.third', available: false },
  ],
}
const literal = [['BDI', 'no']]

const protection = (text: string): (string | null)[][] =>
  screen
    .getAllByText(text, { ignore: 'option' })
    .map((node) => [node.tagName, node.getAttribute('translate')])

afterEach((): void => {
  localeSession.observer?.disconnect()
  localeSession.observer = null
  installScreenComponents().dispose()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

const listChoices = async (name: string | RegExp): Promise<(string | null)[]> =>
  readOptions(await materialField(name))

it('keeps campaign and scenario names while the game words follow the language', async (): Promise<void> => {
  const environment = installMobileEnv({ language: 'fr' })

  vi.stubGlobal(
    'fetch',
    vi.fn(async (address: string | URL): Promise<Response> => {
      const file = new URL(address).pathname.split('/').at(-1)

      if (file === undefined) {
        throw new Error('Missing file name')
      }

      return new Response(
        await readFile(resolve(import.meta.dirname, '../../web', file)),
      )
    }),
  )
  await import('../../web/mobile.mjs')

  const { setLanguage } = await import('../../web/i18n.mjs')

  const title = 'A campaign with a complete title'
  const campaigns = [{ index: 0, name: title }]

  sendState({ mode: 'campaign', campaigns }, environment)

  expect(protection(title)).toEqual(literal)

  const chosen = { mode: 'campaign-scenario', campaignScenario }

  sendState(chosen, environment)

  expect(await screen.findByText('Prêt à jouer')).toBeTruthy()
  expect(protection('Castle')).toEqual(literal)
  expect(protection('Dragon Pass')).toEqual(literal)
  expect(await listChoices('Scénario')).toEqual([
    'Dragon Pass · Terminé',
    'Tower · Verrouillé',
    'Scénario 3 · Verrouillé',
  ])

  setLanguage('en')
  sendState(chosen, environment)

  expect(await listChoices('Scenario')).toEqual([
    'Dragon Pass · Completed',
    'Tower · Locked',
    'Scenario 3 · Locked',
  ])

  environment.restore()
})
