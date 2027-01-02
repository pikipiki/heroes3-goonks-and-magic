import { createHash } from 'node:crypto'

const TARGET = 'tools/migration-harness/import-guard-ast.mts'
const ORIGINAL =
  '5d154b2edc2e5c38e837379956db41fb76fd12d5ea78ae86c81a28c637fa29ba'
const IMPORTS = [
  "import { isCompiler } from './import-guard-compiler.mts'",
  "import { required } from '../../src/browser/required-value.mts'",
  '',
].join('\n')
const PARSE = 'const source = ts.createSourceFile('
const DIAGNOSTICS = 'if (source.parseDiagnostics.length)'
const CHECK_COMPILER =
  "if (!isCompiler(ts)) { reject('invalid TypeScript scanner') }\n"
const CHECK_DIAGNOSTICS = [
  "if (!('parseDiagnostics' in source) || !Array.isArray(source.parseDiagnostics)) {",
  "reject('missing parser diagnostics')",
  '}',
  '',
].join('\n')

export function lockedImportScanner(target: string): boolean {
  return target === TARGET
}

export function importScannerLayout(source: string, target: string): string {
  if (!lockedImportScanner(target)) {
    return source
  }

  const digest = createHash('sha256').update(source).digest('hex')
  if (digest !== ORIGINAL) {
    return source
  }

  const pending = source.replace(
    'pending.pop()',
    "required(pending.pop(), 'pending node')",
  )
  const parsed = pending.replace(PARSE, CHECK_COMPILER + PARSE)
  const checked = parsed.replace(DIAGNOSTICS, CHECK_DIAGNOSTICS + DIAGNOSTICS)

  return IMPORTS + checked.replace(/\bts\b/gu, 'compiler')
}
