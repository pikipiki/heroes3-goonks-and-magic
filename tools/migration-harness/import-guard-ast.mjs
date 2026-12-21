import { reject } from './import-guard-paths.mjs'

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

function literal(ts, node) {
  if (!node || !ts.isStringLiteralLike(node))
    reject('module specifier must be a static string')
  return node.text
}

function metaImport(ts, node) {
  return (
    ts.isMetaProperty(node) && node.keywordToken === ts.SyntaxKind.ImportKeyword
  )
}

function rootGlobal(ts, node) {
  if (ts.isIdentifier(node)) return globalNames.has(node.text)
  if (ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node))
    return rootGlobal(ts, node.expression)
  return metaImport(ts, node)
}

function forbidLoader(ts, node) {
  if (ts.isIdentifier(node) && deniedNames.has(node.text))
    reject('unsafe loader identifier')
  if (ts.isImportEqualsDeclaration(node) || ts.isExternalModuleReference(node))
    reject('CommonJS and import equals are unsupported')
  if (ts.isExportAssignment(node) && node.isExportEquals)
    reject('CommonJS export assignment is unsupported')
  if (
    ts.isPropertyAccessExpression(node) &&
    metaImport(ts, node.expression) &&
    node.name.text !== 'url'
  )
    reject('unsafe import.meta access')
  if (ts.isElementAccessExpression(node)) {
    if (ts.isStringLiteralLike(node.argumentExpression)) {
      if (deniedNames.has(node.argumentExpression.text))
        reject('unsafe loader property')
      if (
        metaImport(ts, node.expression) &&
        node.argumentExpression.text !== 'url'
      )
        reject('unsafe import.meta access')
    } else if (rootGlobal(ts, node.expression))
      reject('computed global loader access')
  }
  if (
    ts.isCallExpression(node) &&
    ts.isPropertyAccessExpression(node.expression) &&
    ts.isIdentifier(node.expression.expression) &&
    node.expression.expression.text === 'Reflect' &&
    node.expression.name.text === 'get'
  ) {
    const [receiver, key] = node.arguments
    if (
      receiver &&
      key &&
      (rootGlobal(ts, receiver) ||
        (ts.isStringLiteralLike(key) && deniedNames.has(key.text)))
    )
      reject('reflective loader access')
  }
  if (ts.isModuleDeclaration(node) && ts.isStringLiteral(node.name))
    reject('ambient external module declaration')
}

function declarationImport(ts, node) {
  if (ts.isImportDeclaration(node)) {
    if (node.attributes || node.assertClause)
      reject('import attributes need separate review')
    return [
      node.importClause?.isTypeOnly ? 'type' : 'static',
      literal(ts, node.moduleSpecifier),
    ]
  }
  if (ts.isExportDeclaration(node) && node.moduleSpecifier) {
    if (node.attributes || node.assertClause)
      reject('export attributes need separate review')
    return [
      node.isTypeOnly ? 'type' : 'static',
      literal(ts, node.moduleSpecifier),
    ]
  }
  return null
}

function callImport(ts, node) {
  if (
    ts.isCallExpression(node) &&
    node.expression.kind === ts.SyntaxKind.ImportKeyword
  ) {
    if (node.arguments.length !== 1)
      reject('dynamic import options need separate review')
    return ['dynamic', literal(ts, node.arguments[0])]
  }
  if (ts.isImportTypeNode(node)) {
    if (!ts.isLiteralTypeNode(node.argument)) reject('nonliteral import type')
    if (node.attributes) reject('import type attributes need separate review')
    return ['type', literal(ts, node.argument.literal)]
  }
  if (ts.isJSDocImportTag(node))
    return ['type', literal(ts, node.moduleSpecifier)]
  return null
}

function scriptKind(ts, file) {
  if (file.endsWith('.tsx')) return ts.ScriptKind.TSX
  if (file.endsWith('.jsx')) return ts.ScriptKind.JSX
  return /\.[cm]?js$/u.test(file) ? ts.ScriptKind.JS : ts.ScriptKind.TS
}

function inspectTree(ts, source) {
  const imports = []
  const pending = [source]
  const visited = new Set()
  while (pending.length) {
    const node = pending.pop()
    if (visited.has(node)) continue
    if (visited.size > 200000) reject('AST bound exceeded')
    visited.add(node)
    forbidLoader(ts, node)
    const imported = declarationImport(ts, node) ?? callImport(ts, node)
    if (imported) imports.push(imported)
    ts.forEachChild(node, (child) => {
      pending.push(child)
    })
    if (Array.isArray(node.jsDoc)) pending.push(...node.jsDoc)
  }
  return imports
}

export function scanImports(ts, file, text) {
  if (
    typeof text !== 'string' ||
    !text.isWellFormed() ||
    Buffer.byteLength(text, 'utf8') > 512 * 1024
  )
    reject('source byte bound')
  const source = ts.createSourceFile(
    file,
    text,
    ts.ScriptTarget.Latest,
    false,
    scriptKind(ts, file),
  )
  if (source.parseDiagnostics.length) reject('source parse failed')
  if (
    source.referencedFiles.length ||
    source.typeReferenceDirectives.length ||
    source.libReferenceDirectives.length ||
    source.amdDependencies.length ||
    source.moduleName
  )
    reject('external source directives need separate review')
  return inspectTree(ts, source)
}
