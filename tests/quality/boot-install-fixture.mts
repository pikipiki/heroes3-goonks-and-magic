import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'

import type { Page } from 'playwright-core'
import type {
  InstallPhase,
  InstallationReport,
} from './boot-install-fixture.types.mts'

const bytes = Buffer.alloc(4096, 42)
const digest = createHash('sha256').update(bytes).digest('hex')
const wasm = `vcmiclient.${digest.slice(0, 16)}.wasm`
const filename = 'Data/startup-fixture.lod'
const indexKey = 'heroes-goonk.asset-index.v1'
const asset = '/assets/startup-fixture.bin'
const manifest = {
  engine: { wasm, sha256: digest },
  files: [
    {
      path: filename,
      size: bytes.length,
      hash: digest,
      url: asset,
      chunks: [{ offset: 0, size: bytes.length, hash: digest }],
    },
  ],
}
const opfs = `
  export const opfsList = async () => ({});
  export const opfsWrite = async (root, path, offset, bytes, size) => {
    window.fixtureWrites.push({ path, offset, length: bytes.length, size });
  };
  export const opfsFlush = async () => {};
  export const opfsUnlink = async () => {};
`

export async function beginInstallFixture(
  page: Page,
  origin: string,
  phase: InstallPhase,
): Promise<() => void> {
  const { promise: download, resolve: releaseDownload } =
    Promise.withResolvers<void>()
  await page.addInitScript(
    ({ wasm, quota }) => {
      window.VCMI_WASM_URL = './' + wasm
      window.fixtureWrites = []
      Object.defineProperty(navigator, 'storage', {
        configurable: true,
        value: {
          getDirectory: async () => ({}),
          persist: async () => true,
          estimate: async () => ({ quota, usage: 0 }),
        },
      })
      performance.now = () => 1000
    },
    { wasm, quota: phase === 'install-storage-quota' ? 100 : 2e9 },
  )
  await page.route(
    (url) => url.origin === origin && url.pathname === '/opfs-worker.js',
    (route) => route.fulfill({ contentType: 'text/javascript', body: opfs }),
  )
  await page.route(origin + '/asset-manifest.json', (route) =>
    phase === 'install-catalogue-error'
      ? route.fulfill({ status: 503 })
      : route.fulfill({ json: manifest }),
  )
  await page.route(origin + asset, async (route) => {
    await download
    return route.fulfill({
      contentType: 'application/octet-stream',
      body: bytes,
    })
  })
  if (phase !== 'install-download') releaseDownload()
  return releaseDownload
}

export async function showInstallPhase(
  page: Page,
  phase: InstallPhase,
): Promise<void> {
  await page.evaluate(() => import('/web/install.mjs'))
  const phaseLabel = {
    'install-download': 'Téléchargement du jeu',
    'install-ready': 'Données prêtes',
    'install-storage-quota': 'Chargement du moteur en mode temporaire…',
    'install-catalogue-error': 'Le catalogue des données est indisponible',
  }[phase]
  const status = page.locator('#status')
  await status.getByText(phaseLabel, { exact: false }).waitFor()
  if (phase === 'install-download')
    await status.getByText('startup-fixture.lod').waitFor()
}

export async function assertInstallResult(
  page: Page,
  phase: InstallPhase,
): Promise<void> {
  const result = await page.evaluate(
    async (key): Promise<InstallationReport> => {
      if (window.goonkAssetsReady === undefined) {
        throw new Error('Missing installation promise')
      }

      const installed = await window.goonkAssetsReady.catch(
        (error: unknown) => {
          if (!(error instanceof Error)) {
            throw new Error('Expected installation error')
          }

          return { error: error.message }
        },
      )
      return {
        installed,
        index: JSON.parse(localStorage.getItem(key) || '{}'),
        writes: window.fixtureWrites,
      }
    },
    indexKey,
  )
  if (phase === 'install-storage-quota') {
    assert.deepEqual(result, {
      installed: { temporary: true },
      index: {},
      writes: [],
    })
  } else if (phase === 'install-catalogue-error') {
    assert.deepEqual(result, {
      installed: { error: 'Le catalogue des données est indisponible' },
      index: {},
      writes: [],
    })
  } else {
    assert.deepEqual(result, {
      installed: { downloaded: bytes.length, reused: 0, files: 1 },
      index: { [filename]: { hash: digest, size: bytes.length } },
      writes: [
        { path: filename, offset: 0, length: bytes.length, size: bytes.length },
      ],
    })
  }
}
