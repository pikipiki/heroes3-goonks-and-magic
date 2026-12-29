import { describe, expect, test } from 'vitest'
import { assertRuntimeManifest } from '../../web/runtime-manifest.mjs'

const engine = {
  wasm: 'vcmiclient.0123456789abcdef.wasm',
  sha256: '0123456789abcdef'.repeat(4),
}
const baseURL = 'https://example.test/heroes-goonk/'
const wasmURL = `./${engine.wasm}`

const invalidManifests: Array<[string, unknown]> = [
  ['absent', undefined],
  ['without an engine', {}],
  ['with a non-string filename', { engine: { ...engine, wasm: 123 } }],
  ['with a non-string checksum', { engine: { ...engine, sha256: null } }],
  ['with a malformed checksum', { engine: { ...engine, sha256: 'abc' } }],
  [
    'with a filename lacking a version',
    { engine: { ...engine, wasm: 'vcmiclient.wasm' } },
  ],
  [
    'with a different checksum prefix',
    { engine: { ...engine, sha256: 'f'.repeat(64) } },
  ],
]

describe('runtime manifest validation', () => {
  test('accepts a content-addressed engine served from a subpath', (): void => {
    expect(
      assertRuntimeManifest({ engine }, `${wasmURL}?v=42#cache`, baseURL),
    ).toBe(engine)
  })

  test.each(invalidManifests)(
    'rejects a manifest %s',
    (_description: string, manifest: unknown): void => {
      expect(() => assertRuntimeManifest(manifest, wasmURL, baseURL)).toThrow(
        expect.objectContaining({ code: 'RUNTIME_DATA_MISMATCH' }),
      )
    },
  )

  test.each([undefined, 'http://[', './vcmiclient.ffffffffffffffff.wasm'])(
    'rejects an invalid or mismatched engine URL %s',
    (invalidURL: unknown): void => {
      expect(() =>
        assertRuntimeManifest({ engine }, invalidURL, baseURL),
      ).toThrow(expect.objectContaining({ code: 'RUNTIME_DATA_MISMATCH' }))
    },
  )
})
