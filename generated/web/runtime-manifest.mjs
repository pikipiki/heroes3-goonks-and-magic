const isPresent = (value) => value !== null && value !== undefined
const isRuntimeEngine = (engine) =>
  isPresent(engine) &&
  typeof engine.wasm === 'string' &&
  typeof engine.sha256 === 'string' &&
  /^[a-f0-9]{64}$/.test(engine.sha256)
const fail = () => {
  const error = new Error(
    'Le moteur et les données ne sont pas de la même version. Recharge la page.',
  )
  error.code = 'RUNTIME_DATA_MISMATCH'
  throw error
}
export function assertRuntimeManifest(manifest, wasmURL, baseURL) {
  const engine = isPresent(manifest) ? manifest.engine : undefined
  if (!isRuntimeEngine(engine)) fail()
  const [, digest] =
    engine.wasm.match(/^vcmiclient\.([a-f0-9]{16})\.wasm$/) ?? []
  if (
    !digest ||
    !engine.sha256.startsWith(digest) ||
    typeof wasmURL !== 'string'
  )
    fail()
  let filename
  try {
    filename = new URL(wasmURL, baseURL).pathname.split('/').pop()
  } catch {
    fail()
  }
  if (filename !== engine.wasm) fail()
  return engine
}
