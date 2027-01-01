import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { validateCandidateImports } from './import-guard.mjs'

declare const process: Pick<
  NodeJS.Process,
  'cwd' | 'stdout' | 'stderr' | 'exitCode'
> & { readonly stdin: AsyncIterable<Uint8Array> }
declare const Object: Pick<ObjectConstructor, 'keys'> & {
  hasOwn(value: object, key: 'manifest'): value is { manifest: unknown }
  hasOwn(value: object, key: 'candidates'): value is { candidates: unknown }
}

const byteLimit = 8 * 1024 * 1024

async function readEnvelope(): Promise<unknown> {
  const chunks: Uint8Array[] = []
  let length = 0
  for await (const chunk of process.stdin) {
    length += chunk.length
    if (length > byteLimit) throw new Error('input envelope exceeds byte bound')

    chunks.push(chunk)
  }

  return JSON.parse(
    new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)),
  )
}

try {
  const requireCompiler = createRequire(
    resolve(process.cwd(), 'tests/quality/package.json'),
  )
  const compiler: unknown = requireCompiler('typescript')
  const envelope = await readEnvelope()
  if (typeof envelope !== 'object' || envelope === null) {
    throw new Error('invalid envelope')
  }

  if (
    Object.keys(envelope).length !== 2 ||
    !Object.hasOwn(envelope, 'manifest') ||
    !Object.hasOwn(envelope, 'candidates')
  )
    throw new Error('invalid envelope')

  const files = validateCandidateImports(
    compiler,
    envelope.manifest,
    envelope.candidates,
  )
  process.stdout.write(JSON.stringify({ ok: true, files }) + '\n')
} catch {
  process.stderr.write('candidate import/write-set guard rejected input\n')
  process.exitCode = 1
}
