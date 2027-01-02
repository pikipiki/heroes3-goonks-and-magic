import type { Compiler } from './import-guard-ast.types.mts'

const METHODS = [
  'createSourceFile',
  'forEachChild',
  'isCallExpression',
  'isElementAccessExpression',
  'isExportAssignment',
  'isExportDeclaration',
  'isExternalModuleReference',
  'isIdentifier',
  'isImportDeclaration',
  'isImportEqualsDeclaration',
  'isImportTypeNode',
  'isJSDocImportTag',
  'isLiteralTypeNode',
  'isMetaProperty',
  'isModuleDeclaration',
  'isPropertyAccessExpression',
  'isStringLiteral',
  'isStringLiteralLike',
]
const ENUMS: [string, string][] = [
  ['ScriptKind', 'JS'],
  ['ScriptKind', 'JSX'],
  ['ScriptKind', 'TS'],
  ['ScriptKind', 'TSX'],
  ['ScriptTarget', 'Latest'],
  ['SyntaxKind', 'ImportKeyword'],
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function isCompiler(value: unknown): value is Compiler {
  if (!isRecord(value)) {
    return false
  }

  for (const method of METHODS) {
    if (typeof value[method] !== 'function') {
      return false
    }
  }

  for (const [group, member] of ENUMS) {
    const values = value[group]
    if (!isRecord(values) || typeof values[member] !== 'number') {
      return false
    }
  }

  return true
}
