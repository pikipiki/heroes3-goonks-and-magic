import typescript from 'typescript'
import {
  identifiers,
  usesOnlyMethods,
  readsCollector,
  readsTerrainCatalogue,
} from './migration-guard-imports.mts'

import type { RequiredCall } from './migration-required-guard.types.mts'
import type { CallExpression, SourceFile, Identifier } from 'typescript'

function fileSystemImport(root: SourceFile): boolean {
  const imports = root.statements.filter(typescript.isImportDeclaration)
  const fileSystem = imports.find(
    (entry) => entry.importClause?.name?.text === 'fs',
  )
  const path = fileSystem?.moduleSpecifier
  const literalPath = path && typescript.isStringLiteral(path)
  if (!literalPath || path.text !== 'node:fs') {
    return false
  }

  return identifiers(root, 'fs').every((name) => {
    if (name === fileSystem.importClause?.name) {
      return true
    }

    const member = name.parent
    if (
      !typescript.isPropertyAccessExpression(member) ||
      member.expression !== name
    ) {
      return false
    }

    const call = member.parent

    return typescript.isCallExpression(call) && call.expression === member
  })
}

function directParser(name: Identifier): boolean {
  const declaration = name.parent
  if (
    !typescript.isVariableDeclaration(declaration) ||
    declaration.name !== name
  ) {
    return false
  }

  const list = declaration.parent
  if (
    !typescript.isVariableDeclarationList(list) ||
    !(list.flags & typescript.NodeFlags.Const)
  ) {
    return false
  }

  const topLevel = typescript.isSourceFile(list.parent.parent)
  const reader = declaration.initializer
  const localReader = reader && typescript.isArrowFunction(reader)
  if (!topLevel || !localReader) {
    return false
  }

  if (reader.modifiers?.length) {
    return false
  }

  const [parameter] = reader.parameters
  const singleInput = reader.parameters.length === 1 && parameter
  if (!singleInput || !typescript.isIdentifier(parameter.name)) {
    return false
  }

  if (parameter.initializer || parameter.dotDotDotToken) {
    return false
  }

  return parsesFile(reader.body, parameter.name.text)
}

function parsesFile(body: typescript.ConciseBody, input: string): boolean {
  if (!typescript.isCallExpression(body) || body.arguments.length !== 1) {
    return false
  }

  if (typescript.isOptionalChain(body)) {
    return false
  }

  const [argument] = body.arguments
  const readCall = argument && typescript.isCallExpression(argument)
  if (!readCall || body.expression.getText() !== 'JSON.parse') {
    return false
  }

  if (typescript.isOptionalChain(argument)) {
    return false
  }

  const [path, encoding] = argument.arguments
  const fileArguments = path && argument.arguments.length <= 2
  if (!fileArguments || argument.expression.getText() !== 'fs.readFileSync') {
    return false
  }

  if (encoding) {
    if (!typescript.isStringLiteral(encoding) || encoding.text !== 'utf8') {
      return false
    }
  }

  if (typescript.isIdentifier(path)) {
    return path.text === input
  }

  if (
    !typescript.isBinaryExpression(path) ||
    path.operatorToken.kind !== typescript.SyntaxKind.PlusToken
  ) {
    return false
  }

  return path.left.getText() === 'root' && path.right.getText() === input
}

function readsJsonFile(call: CallExpression): boolean {
  const reader = call.expression
  const localRead = typescript.isIdentifier(reader) && reader.text === 'read'
  if (!localRead || call.arguments.length !== 1) {
    return false
  }

  const root = call.getSourceFile()
  if (
    !fileSystemImport(root) ||
    !usesOnlyMethods(root, 'JSON', ['parse', 'stringify'])
  ) {
    return false
  }

  const references = identifiers(root, reader.text)
  const bindings = references.filter(directParser)
  if (bindings.length !== 1) {
    return false
  }

  return references.every((name) => {
    const parent = name.parent
    const direct =
      typescript.isCallExpression(parent) && parent.expression === name

    return direct || name === bindings[0]
  })
}

export function parsedFixture(call: RequiredCall): boolean {
  const [value] = call.arguments
  if (
    !typescript.isCallExpression(value) ||
    typescript.isOptionalChain(value)
  ) {
    return false
  }

  const parser = value.expression
  if (call.arguments[1].text === 'terrainCatalogue') {
    return readsTerrainCatalogue(value)
  }

  if (call.arguments[1].text === 'garbageCollector') {
    return readsCollector(value)
  }

  if (readsJsonFile(value)) {
    return true
  }

  if (
    !typescript.isPropertyAccessExpression(parser) ||
    typescript.isOptionalChain(parser)
  ) {
    return false
  }

  const receiver = parser.expression
  const json = typescript.isIdentifier(receiver) && receiver.text === 'JSON'

  return json && parser.name.text === 'parse'
}
