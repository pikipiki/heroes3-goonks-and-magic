import { combinations, oddValues } from '../inputs.mjs'

const digest = '0123456789abcdef'
const names = [
  `vcmiclient.${digest}.wasm`,
  'vcmiclient.ffffffffffffffff.wasm',
  'vcmiclient.wasm',
  `x/vcmiclient.${digest}.wasm`,
  `vcmiclient.${digest}.wasm\n`,
  `vcmiclient.${digest.toUpperCase()}.wasm`,
  ...oddValues,
]
const checksums = [
  digest.repeat(4),
  'f'.repeat(64),
  `${digest.repeat(4)}\n`,
  'abc',
  digest.repeat(4).toUpperCase(),
  ...oddValues,
]
const locations = [
  ...names.map((name) => `./${name}`),
  `./a/${names[0]}?v=1#cache`,
  `./${names[0]}/`,
  'http://[',
  `https://host.test/${names[0]}`,
  new URL(`https://host.test/${names[0]}`),
  ...oddValues,
]

export default function* runtimeManifestCases() {
  const accept = (manifest, location, origin) => [
    `${JSON.stringify(manifest)} ${String(location)} ${origin}`,
    (module) => {
      const engine = module.assertRuntimeManifest(manifest, location, origin)
      return [engine === manifest.engine, engine]
    },
  ]
  for (const engine of combinations({ wasm: names, sha256: checksums }))
    for (const location of locations)
      for (const origin of ['https://example.test/game/', 'invalid'])
        yield accept({ engine }, location, origin)
  const complete = { wasm: names[0], sha256: checksums[0], bytes: 5 }
  const callable = Object.assign(() => {}, { engine: complete })
  for (const manifest of [
    ...oddValues,
    {},
    [],
    callable,
    Object.create({ engine: complete }),
    { engine: complete, files: [] },
    { engine: Object.assign(() => {}, complete) },
    { engine: Object.assign([], complete) },
    ...oddValues.map((engine) => ({ engine })),
  ])
    yield accept(manifest, `./${names[0]}`, 'https://example.test/')
}
