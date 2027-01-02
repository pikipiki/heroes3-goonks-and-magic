import { isCompiler } from './import-guard-compiler.mts'
import { required } from '../../src/browser/required-value.mts'
import { reject } from './import-guard-paths.mts'

import type { Node, ScriptKind } from 'typescript'
import type {
  Compiler,
  ModuleImport,
  SyntaxNode,
} from './import-guard-ast.types.mts'

const deniedNames = new Set([
  'require',
  'createRequire',
  'eval',
  'Function',
  'AsyncFunction',
  'GeneratorFunction',
  'AsyncGeneratorFunction',
  'importScripts',
  'Worker',
  'SharedWorker',
  'constructor',
  'getBuiltinModule',
  'mainModule',
  'binding',
  'dlopen',
  'globEager',
])
const globalNames = new Set([
  'globalThis',
  'global',
  'window',
  'self',
  'process',
  'module',
  'document',
])

function literal(compiler: Compiler, node: Node | undefined): string {
  if (!node || !compiler.isStringLiteralLike(node))
    reject('module specifier must be a static string')

  return node.text
}

function metaImport(compiler: Compiler, node: Node): boolean {
  return (
    compiler.isMetaProperty(node) &&
    node.keywordToken === compiler.SyntaxKind.ImportKeyword
  )
}

function rootGlobal(compiler: Compiler, node: Node): boolean {
  if (compiler.isIdentifier(node)) return globalNames.has(node.text)

  if (
    compiler.isPropertyAccessExpression(node) ||
    compiler.isElementAccessExpression(node)
  )
    return rootGlobal(compiler, node.expression)

  return metaImport(compiler, node)
}

function forbidLoader(compiler: Compiler, node: Node): void {
  if (compiler.isIdentifier(node) && deniedNames.has(node.text))
    reject('unsafe loader identifier')

  if (
    compiler.isImportEqualsDeclaration(node) ||
    compiler.isExternalModuleReference(node)
  )
    reject('CommonJS and import equals are unsupported')

  if (compiler.isExportAssignment(node) && node.isExportEquals)
    reject('CommonJS export assignment is unsupported')

  if (
    compiler.isPropertyAccessExpression(node) &&
    metaImport(compiler, node.expression) &&
    node.name.text !== 'url'
  )
    reject('unsafe import.meta access')

  if (compiler.isElementAccessExpression(node)) {
    if (compiler.isStringLiteralLike(node.argumentExpression)) {
      if (deniedNames.has(node.argumentExpression.text))
        reject('unsafe loader property')

      if (
        metaImport(compiler, node.expression) &&
        node.argumentExpression.text !== 'url'
      )
        reject('unsafe import.meta access')
    } else if (rootGlobal(compiler, node.expression))
      reject('computed global loader access')
  }

  if (
    compiler.isCallExpression(node) &&
    compiler.isPropertyAccessExpression(node.expression) &&
    compiler.isIdentifier(node.expression.expression) &&
    node.expression.expression.text === 'Reflect' &&
    node.expression.name.text === 'get'
  ) {
    const [receiver, key] = node.arguments
    if (
      receiver &&
      key &&
      (rootGlobal(compiler, receiver) ||
        (compiler.isStringLiteralLike(key) && deniedNames.has(key.text)))
    )
      reject('reflective loader access')
  }

  if (compiler.isModuleDeclaration(node) && compiler.isStringLiteral(node.name))
    reject('ambient external module declaration')
}

function declarationImport(
  compiler: Compiler,
  node: Node,
): ModuleImport | null {
  if (compiler.isImportDeclaration(node)) {
    if (node.attributes || node.assertClause)
      reject('import attributes need separate review')

    return [
      node.importClause?.isTypeOnly ? 'type' : 'static',
      literal(compiler, node.moduleSpecifier),
    ]
  }

  if (compiler.isExportDeclaration(node) && node.moduleSpecifier) {
    if (node.attributes || node.assertClause)
      reject('export attributes need separate review')

    return [
      node.isTypeOnly ? 'type' : 'static',
      literal(compiler, node.moduleSpecifier),
    ]
  }

  return null
}

function callImport(compiler: Compiler, node: Node): ModuleImport | null {
  if (
    compiler.isCallExpression(node) &&
    node.expression.kind === compiler.SyntaxKind.ImportKeyword
  ) {
    if (node.arguments.length !== 1)
      reject('dynamic import options need separate review')

    return ['dynamic', literal(compiler, node.arguments[0])]
  }

  if (compiler.isImportTypeNode(node)) {
    if (!compiler.isLiteralTypeNode(node.argument))
      reject('nonliteral import type')

    if (node.attributes) reject('import type attributes need separate review')

    return ['type', literal(compiler, node.argument.literal)]
  }

  if (compiler.isJSDocImportTag(node))
    return ['type', literal(compiler, node.moduleSpecifier)]

  return null
}

function scriptKind(compiler: Compiler, file: string): ScriptKind {
  if (file.endsWith('.tsx')) return compiler.ScriptKind.TSX

  if (file.endsWith('.jsx')) return compiler.ScriptKind.JSX

  return /\.[cm]?js$/u.test(file)
    ? compiler.ScriptKind.JS
    : compiler.ScriptKind.TS
}

function inspectTree(compiler: Compiler, source: Node): ModuleImport[] {
  const imports: ModuleImport[] = []
  const pending: SyntaxNode[] = [source]
  const visited = new Set<Node>()
  while (pending.length) {
    const node = required(pending.pop(), 'pending node')
    if (visited.has(node)) continue

    if (visited.size > 200000) reject('AST bound exceeded')

    visited.add(node)
    forbidLoader(compiler, node)
    const imported =
      declarationImport(compiler, node) ?? callImport(compiler, node)
    if (imported) imports.push(imported)

    compiler.forEachChild(node, (child) => {
      pending.push(child)
    })
    if (Array.isArray(node.jsDoc)) pending.push(...node.jsDoc)
  }

  return imports
}

export function scanImports(
  compiler: unknown,
  file: string,
  text: unknown,
): ModuleImport[] {
  if (
    typeof text !== 'string' ||
    !text.isWellFormed() ||
    Buffer.byteLength(text, 'utf8') > 512 * 1024
  )
    reject('source byte bound')

  if (!isCompiler(compiler)) {
    reject('invalid TypeScript scanner')
  }

  const source = compiler.createSourceFile(
    file,
    text,
    compiler.ScriptTarget.Latest,
    false,
    scriptKind(compiler, file),
  )
  if (
    !('parseDiagnostics' in source) ||
    !Array.isArray(source.parseDiagnostics)
  ) {
    reject('missing parser diagnostics')
  }

  if (source.parseDiagnostics.length) reject('source parse failed')

  if (
    source.referencedFiles.length ||
    source.typeReferenceDirectives.length ||
    source.libReferenceDirectives.length ||
    source.amdDependencies.length ||
    source.moduleName
  )
    reject('external source directives need separate review')

  return inspectTree(compiler, source)
}
