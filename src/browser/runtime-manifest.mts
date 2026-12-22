interface EngineRecord {
  readonly wasm?: unknown
  readonly sha256?: unknown
}

export interface RuntimeEngine extends EngineRecord {
  readonly wasm: string
  readonly sha256: string
}

export interface RuntimeManifest {
  readonly engine?: EngineRecord | null
}

const isRuntimeEngine = (
  engine: EngineRecord | null | undefined,
): engine is RuntimeEngine =>
  !!engine &&
  typeof engine.wasm === 'string' &&
  typeof engine.sha256 === 'string' &&
  /^[a-f0-9]{64}$/.test(engine.sha256)

export function assertRuntimeManifest(
  manifest: RuntimeManifest | null | undefined,
  wasmURL: unknown,
  baseURL: string,
): RuntimeEngine {
  const engine = manifest?.engine
  const fail: () => never = () => {
    const error: Error & { code?: string } = new Error(
      'Le moteur et les données ne sont pas de la même version. Recharge la page.',
    )
    error.code = 'RUNTIME_DATA_MISMATCH'
    throw error
  }
  if (!isRuntimeEngine(engine)) fail()
  const [, digest] =
    engine.wasm.match(/^vcmiclient\.([a-f0-9]{16})\.wasm$/) ?? []
  if (
    !digest ||
    !engine.sha256.startsWith(digest) ||
    typeof wasmURL !== 'string'
  )
    fail()
  let filename: string | undefined
  try {
    filename = new URL(wasmURL, baseURL).pathname.split('/').pop()
  } catch {
    fail()
  }
  if (filename !== engine.wasm) fail()
  return engine
}
