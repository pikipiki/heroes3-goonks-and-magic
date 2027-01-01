import typescript from 'typescript'

import { sameErasedModule } from './check-erased-module.mts'
import { identifiers, trustedNamedImport } from './migration-guard-imports.mts'

import type { SourceFile } from 'typescript'
import type { GuardEdit } from './migration-guard-aliases.types.mts'

const GUARD = 'requireShellEntries'
const MODULE = './shell-entries.mts'
const IMPORT = "import { requireShellEntries } from './shell-entries.mts'"
const READER = `async function readEntries(page, label) {
  const output = page.getByLabel(label, { exact: true })
  return requireShellEntries(JSON.parse((await output.textContent()) || '[]'), label)
}`

export function shellEntryEdits(
  previous: SourceFile,
  proposed: SourceFile,
  target: string,
): GuardEdit[] {
  if (target !== 'work/browser-tests/shell-fixture.mts') {
    return []
  }

  if (
    identifiers(previous, GUARD).length ||
    !trustedNamedImport(proposed, GUARD, MODULE)
  ) {
    return []
  }

  const [binding, reference, extra] = identifiers(proposed, GUARD)
  const singleCall = reference && !extra
  if (!binding || !singleCall) {
    return []
  }

  const declaration = typescript.findAncestor(
    binding,
    typescript.isImportDeclaration,
  )
  if (!declaration || !sameErasedModule(IMPORT, declaration.getText())) {
    return []
  }

  const call = reference.parent
  if (!typescript.isCallExpression(call) || call.expression !== reference) {
    return []
  }

  const reader = typescript.findAncestor(call, typescript.isFunctionDeclaration)
  const [value] = call.arguments
  const validReader =
    reader && sameErasedModule('export ' + READER, reader.getText())
  if (!value || !validReader) {
    return []
  }

  return [
    { start: declaration.getStart(), end: declaration.end, text: '' },
    { start: call.getStart(), end: call.end, text: value.getText() },
  ]
}
