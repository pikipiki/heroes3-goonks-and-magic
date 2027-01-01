import typescript from 'typescript'

import {
  identifiers,
  trustedDefaultImport,
  usesOnlyMethods,
} from './migration-guard-imports.mts'

import type { CallExpression, Identifier, Node, SourceFile } from 'typescript'

function usesNativeJson(root: SourceFile): boolean {
  return identifiers(root, 'JSON').every((name) => {
    const member = name.parent
    if (typescript.isVariableDeclaration(member)) {
      const list = member.parent
      if (!typescript.isVariableDeclarationList(list) || member.initializer) {
        return false
      }

      const statement = list.parent
      if (
        !typescript.isVariableStatement(statement) ||
        statement.parent !== root
      ) {
        return false
      }

      const declared = statement.modifiers?.some(
        (modifier) => modifier.kind === typescript.SyntaxKind.DeclareKeyword,
      )
      const constant = list.flags & typescript.NodeFlags.Const

      const ambientConstant = declared && constant

      return Boolean(ambientConstant && member.name === name)
    }

    if (
      !typescript.isPropertyAccessExpression(member) ||
      member.expression !== name
    ) {
      return false
    }

    const caller = member.parent
    if (!typescript.isCallExpression(caller) || caller.expression !== member) {
      return false
    }

    return member.name.text === 'parse' || member.name.text === 'stringify'
  })
}

function readsRelativeResource(path: Node, input: string): boolean {
  if (
    !typescript.isNewExpression(path) ||
    path.expression.getText() !== 'URL'
  ) {
    return false
  }

  const parameters = path.arguments
  if (!parameters || parameters.length !== 2) {
    return false
  }

  const [resource, base] = parameters
  if (!resource || base?.getText() !== 'import.meta.url') {
    return false
  }

  const names = identifiers(path.getSourceFile(), 'URL')
  if (names.length !== 1 || !typescript.isBinaryExpression(resource)) {
    return false
  }

  const prefix = resource.left
  if (!typescript.isStringLiteral(prefix)) {
    return false
  }

  const knownRoot = prefix.text === '../mod/goonk/' || prefix.text === '../'
  if (!knownRoot) {
    return false
  }

  return (
    resource.operatorToken.kind === typescript.SyntaxKind.PlusToken &&
    resource.right.getText() === input
  )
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

  const scope = list.parent.parent
  const topLevel = typescript.isSourceFile(scope)
  if (!topLevel) {
    if (!typescript.isBlock(scope)) {
      return false
    }

    const reads = identifiers(name.getSourceFile(), name.text)
    const localUses = reads.every((entry) => {
      const withinScope = declaration.end < entry.pos && entry.end < scope.end

      return entry === name || withinScope
    })
    if (!localUses) {
      return false
    }
  }

  const reader = declaration.initializer
  const localReader = reader && typescript.isArrowFunction(reader)
  if (!localReader) {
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

  if (
    typescript.isBinaryExpression(path) &&
    path.operatorToken.kind === typescript.SyntaxKind.PlusToken
  ) {
    const prefix = path.left
    if (
      typescript.isBinaryExpression(prefix) &&
      typescript.isStringLiteral(path.right)
    ) {
      const base = prefix.left
      const folder =
        typescript.isStringLiteral(base) &&
        ['mod/goonk/Content/config/', 'mod/tum-era/content/config/'].includes(
          base.text,
        )
      const suffix = path.right.text === '.json'
      const joined =
        prefix.operatorToken.kind === typescript.SyntaxKind.PlusToken

      const jsonPath = folder && suffix
      const sameName = joined && prefix.right.getText() === input

      return jsonPath && sameName
    }
  }

  if (typescript.isNewExpression(path)) {
    return readsRelativeResource(path, input)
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

export function readsJsonFile(call: CallExpression): boolean {
  const reader = call.expression
  const localRead = typescript.isIdentifier(reader) && reader.text === 'read'
  if (!localRead || call.arguments.length !== 1) {
    return false
  }

  const root = call.getSourceFile()
  if (!trustedDefaultImport(root, 'fs', 'node:fs') || !usesNativeJson(root)) {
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

export function readsMergedRecords(call: CallExpression): boolean {
  const method = call.expression
  if (
    !typescript.isPropertyAccessExpression(method) ||
    typescript.isOptionalChain(method)
  ) {
    return false
  }

  const receiver = method.expression
  if (!typescript.isIdentifier(receiver) || receiver.text !== 'Object') {
    return false
  }

  const [target, source] = call.arguments
  const literalTarget = target && typescript.isObjectLiteralExpression(target)
  if (!literalTarget || target.properties.length) {
    return false
  }

  const spread = source && typescript.isSpreadElement(source)
  if (!spread || call.arguments.length !== 2) {
    return false
  }

  const root = call.getSourceFile()

  return (
    method.name.text === 'assign' &&
    usesOnlyMethods(root, 'Object', [
      'assign',
      'entries',
      'keys',
      'values',
      'hasOwn',
    ])
  )
}

function indexedPath(value: Node): boolean {
  if (
    !typescript.isElementAccessExpression(value) ||
    typescript.isOptionalChain(value)
  ) {
    return false
  }

  if (!typescript.isIdentifier(value.expression)) {
    return false
  }

  const index = value.argumentExpression
  if (typescript.isIdentifier(index) || typescript.isNumericLiteral(index)) {
    return true
  }

  if (!typescript.isBinaryExpression(index)) {
    return false
  }

  const offset = index.operatorToken.kind === typescript.SyntaxKind.PlusToken
  const fixed =
    typescript.isIdentifier(index.left) &&
    typescript.isNumericLiteral(index.right)

  return offset && fixed
}

export function fileIdentityField(
  guard: Node,
): typescript.PropertyAccessExpression | undefined {
  if (!typescript.isCallExpression(guard)) {
    return undefined
  }

  const [value] = guard.arguments
  if (!value || !indexedPath(value)) {
    return undefined
  }

  const read = guard.parent
  if (!typescript.isCallExpression(read) || typescript.isOptionalChain(read)) {
    return undefined
  }

  const root = guard.getSourceFile()
  const singlePath = read.arguments.length === 1 && read.arguments[0] === guard
  if (!singlePath || read.expression.getText(root) !== 'fs.statSync') {
    return undefined
  }

  const field = read.parent
  if (
    !typescript.isPropertyAccessExpression(field) ||
    typescript.isOptionalChain(field)
  ) {
    return undefined
  }

  return trustedDefaultImport(root, 'fs', 'node:fs') ? field : undefined
}
