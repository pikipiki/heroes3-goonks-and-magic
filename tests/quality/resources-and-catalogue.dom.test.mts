import { afterEach, expect, it, vi } from 'vitest'
import { screen } from 'storybook/test'
import { localeSession } from '../../web/locale-state.mjs'
import {
  compactResource,
  renderResources,
  resourceIconURL,
} from '../../web/resources.mjs'

import { required } from '../../src/browser/required-value.mts'

import type { ModResourceIcon } from '../../src/browser/resources.types.mts'

const amounts = [1, 2, 3, 4, 5, 6, 99_999]
const language = localeSession.language

afterEach(() => {
  document.body.replaceChildren()
  localeSession.language = language
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.resetModules()
})

it('writes gold in full and shortens the other large amounts', () => {
  localeSession.language = 'en'

  const bar = document.createElement('div')

  document.body.append(bar)
  renderResources(bar, [100_000, 0, 0, 0, 0, 99_999, 100_000])

  expect(
    screen.getAllByRole('listitem').map(({ textContent }) => textContent),
  ).toEqual(['100k', '0', '0', '0', '0', '99,999', '100\u202f000'])
  expect(compactResource(999)).toBe('999')
  expect(compactResource(1000)).toBe('1k')
  expect(compactResource(1290)).toBe('1.2k')
})

it('reports a resource row removed by the page', () => {
  const bar = document.createElement('div')

  document.body.append(bar)
  renderResources(bar, amounts)
  required(screen.getAllByRole('listitem').at(-1), 'last resource row').remove()

  expect(() => renderResources(bar, amounts)).toThrow(TypeError)
})

it('never looks for an icon outside the game files', () => {
  const resource: ModResourceIcon = {
    icon: 'a/../secret.png',
    scope: '',
    baseline: false,
  }
  const entries = [{ path: 'sprites/a/../secret.png', url: 'blob:secret' }]

  expect(resourceIconURL(resource, entries)).toBe('')
  expect(resourceIconURL({ ...resource, icon: '' }, entries)).toBe('')
})

it('finds the icon of a mod written with Windows separators', () => {
  const resource: ModResourceIcon = {
    icon: 'Icons\\Ruby.png',
    scope: 'goonk.gems',
    baseline: false,
  }
  const entries = [
    {
      path: 'Mods\\goonk\\Mods\\gems\\Content\\sprites\\icons\\ruby.png',
      url: 'blob:ruby',
    },
  ]

  expect(resourceIconURL(resource, entries)).toBe('blob:ruby')
})

it('reports an unusable translation catalogue and keeps the original text', async () => {
  const report = vi.spyOn(console, 'error').mockImplementation(() => {})

  vi.stubGlobal('fetch', async () => Response.json({ Bois: 5 }))
  vi.resetModules()

  const { translate } = await import('../../web/i18n.mjs')

  expect(report).toHaveBeenCalledWith(
    'Translation catalogue unavailable',
    expect.objectContaining({
      message: 'Translation catalogue invalid: i18n-dictionary.json',
    }),
  )
  expect(translate('Bois', 'en')).toBe('Bois')
})
