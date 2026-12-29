import { afterEach, expect, it, vi } from 'vitest'
import { screen, waitFor } from 'storybook/test'

afterEach(() => {
  document.body.replaceChildren()
  localStorage.clear()
  vi.unstubAllGlobals()
})

it('translates a creature name again when the engine changes its language', async () => {
  const catalogue: Record<string, string> = { Rock: 'Stone', Bois: 'Wood' }

  vi.stubGlobal('fetch', async (address: unknown) =>
    Response.json(String(address).includes('dictionary') ? catalogue : {}),
  )

  const name = document.createElement('p')

  name.textContent = 'Rock'
  document.body.append(name)

  const { setEngineLanguage } = await import('../../web/i18n.mjs')

  expect(screen.getByText('Rock')).toBe(name)

  setEngineLanguage('fr')

  expect(screen.getByText('Stone')).toBe(name)

  setEngineLanguage('en')

  expect(screen.getByText('Rock')).toBe(name)

  name.textContent = 'Bois'
  await waitFor(() => expect(screen.getByText('Wood')).toBe(name))
})
