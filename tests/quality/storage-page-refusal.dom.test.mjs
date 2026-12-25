import { screen, userEvent } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'

const clear = 'Libérer l’espace du jeu'
const confirm = 'Oui, supprimer les fichiers du jeu'

const action = (name) => screen.queryByRole('button', { name })

afterEach(() => {
  vi.doUnmock('../../work/vcmi-wasm/lib/html5/opfs-worker.js')
  document.body.innerHTML = ''
})

it('shows the reason of a refused deletion that is not an error object', async () => {
  const files = {
    [`/home/web_user/.local/share/vcmi/Data/H3.lod`]: { size: 4096 },
  }
  const listMock = vi.fn(async () => files)

  Object.defineProperty(navigator, 'locks', {
    configurable: true,
    value: { request: (_name, _options, callback) => callback({}) },
  })
  document.body.innerHTML = '<main id="storage-manager"></main>'
  vi.resetModules()
  vi.doMock('../../work/vcmi-wasm/lib/html5/opfs-worker.js', () => ({
    opfsList: listMock,
    opfsUnlink: () => Promise.reject('disque retiré'),
    opfsFlush: vi.fn(),
  }))
  await import('../../web/storage-page.mjs')
  await vi.waitFor(() => expect(action(clear)?.disabled).toBe(false))
  await userEvent.click(action(clear))
  await userEvent.click(action(confirm))

  const status = screen.getByRole('status')

  await vi.waitFor(() => expect(status.textContent).toContain('disque retiré'))
})
