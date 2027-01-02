import typescript from 'typescript'
import {
  checksBrowserFixture,
  checksPressRecorders,
  browserFixtureModule,
} from './migration-browser-guards.mts'
import { sameErasedModule } from './check-erased-module.mts'
import {
  identifiers,
  trustedNamedImport,
  readsCollector,
  readsSkillFixture,
  readsTerrainCatalogue,
} from './migration-guard-imports.mts'

import { readsJsonFile, readsMergedRecords } from './migration-file-reader.mts'

import type { RequiredCall } from './migration-required-guard.types.mts'
import type { CallExpression, Identifier } from 'typescript'

const CAVE = 'work/browser-tests/qualify-cave-demolition.mts'
export const TOWN_TESTS: ReadonlyMap<string, string> = new Map([
  ['work/browser-tests/qualify-tavern-candidate.mts', 'candidate'],
  ['work/browser-tests/qualify-commander-states.mts', 'candidate'],
  ['work/browser-tests/qualify-campaign-bonus.mts', 'bonus'],
  ['work/browser-tests/qualify-city-scenes.mts', 'turn'],
  ['work/browser-tests/qualify-town-transfer.mts', 'command'],
  [CAVE, 'command'],
])

const IDENTITY_COMPILER = 'compileAdvancedClassIdentity'
const IDENTITY_MODULE =
  '../scripts/era-bridge/gameplay/advanced-class-identity.mjs'

function importsCompiler(
  name: Identifier,
  modulePath: string,
  count: number,
): boolean {
  const binding = name.parent
  if (!typescript.isBindingElement(binding) || binding.name !== name) {
    return false
  }

  if (binding.dotDotDotToken) {
    return false
  }

  if (binding.propertyName || binding.initializer) {
    return false
  }

  const pattern = binding.parent
  if (
    !typescript.isObjectBindingPattern(pattern) ||
    pattern.elements.length !== count
  ) {
    return false
  }

  const declaration = pattern.parent
  if (!typescript.isVariableDeclaration(declaration)) {
    return false
  }

  const list = declaration.parent
  if (
    !typescript.isVariableDeclarationList(list) ||
    !(list.flags & typescript.NodeFlags.Const)
  ) {
    return false
  }

  const initializer = declaration.initializer
  if (!initializer || !typescript.isAwaitExpression(initializer)) {
    return false
  }

  const request = initializer.expression
  if (!typescript.isCallExpression(request) || request.arguments.length !== 1) {
    return false
  }

  const [path] = request.arguments
  if (!path || !typescript.isStringLiteral(path)) {
    return false
  }

  return (
    request.expression.kind === typescript.SyntaxKind.ImportKeyword &&
    path.text === modulePath
  )
}

function readsCompiler(
  value: CallExpression,
  symbol: string,
  modulePath: string,
  count: number,
): boolean {
  const callee = value.expression
  if (!typescript.isIdentifier(callee) || callee.text !== symbol) {
    return false
  }

  const names = identifiers(value.getSourceFile(), symbol)
  const imports = names.filter((name) =>
    importsCompiler(name, modulePath, count),
  )
  const [binding] = imports
  if (imports.length !== 1 || !binding) {
    return false
  }

  const scope = typescript.findAncestor(binding, typescript.isBlock)
  if (!scope || value.arguments.length !== 1) {
    return false
  }

  const local = binding.end < value.pos && value.end < scope.end
  if (!local) {
    return false
  }

  return names.every((name) => {
    const call = name.parent
    const direct = typescript.isCallExpression(call) && call.expression === name

    return binding === name || direct
  })
}

function readsNodeArguments(call: RequiredCall): boolean {
  const declaration = call.parent
  if (
    !typescript.isVariableDeclaration(declaration) ||
    declaration.initializer !== call
  ) {
    return false
  }

  if (!typescript.isIdentifier(declaration.name)) {
    return false
  }

  const list = declaration.parent
  if (
    !typescript.isVariableDeclarationList(list) ||
    list.declarations.length !== 1
  ) {
    return false
  }

  if (
    !(list.flags & typescript.NodeFlags.Const) ||
    !typescript.isVariableStatement(list.parent)
  ) {
    return false
  }

  if (!typescript.isSourceFile(list.parent.parent)) {
    return false
  }

  const [value] = call.arguments
  if (
    !typescript.isPropertyAccessExpression(value) ||
    typescript.isOptionalChain(value)
  ) {
    return false
  }

  if (
    value.name.text !== 'argv' ||
    !typescript.isIdentifier(value.expression)
  ) {
    return false
  }

  if (value.expression.text !== 'process') {
    return false
  }

  return identifiers(call.getSourceFile(), 'process').every(
    (name) =>
      typescript.isPropertyAccessExpression(name.parent) &&
      name.parent.expression === name,
  )
}

function readsPackageLoader(value: CallExpression): boolean {
  const parser = value.expression
  const [script, context] = value.arguments
  const direct =
    parser.getText() === 'runInNewContext' && value.arguments.length === 2
  const original =
    script?.getText() === '`${source}fetchRemotePackage`' &&
    context?.getText() === 'namespace'
  const valid = direct && original

  return (
    valid &&
    trustedNamedImport(value.getSourceFile(), 'runInNewContext', 'node:vm')
  )
}

function readsJsonData(value: CallExpression): boolean {
  const parser = value.expression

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

function parsedFixture(call: RequiredCall): boolean {
  if (call.arguments[1].text === 'nodeArguments') {
    return readsNodeArguments(call)
  }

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

  const schema = call.arguments[1].text
  if (schema === 'packageLoader' || schema === 'garbageCollector') {
    return schema === 'packageLoader'
      ? readsPackageLoader(value)
      : readsCollector(value)
  }

  if (schema === 'skillProgram' || schema === 'advancedCore') {
    return readsSkillFixture(value, schema)
  }

  if (schema === 'pointsProgram') {
    return readsCompiler(
      value,
      'compileAdvancedClassPoints',
      '../scripts/era-bridge/gameplay/advanced-class-points.mjs',
      2,
    )
  }

  if (schema === 'mergedSteps') {
    return readsCompiler(
      value,
      'mergeNativeInitializers',
      '../scripts/era-bridge/campaigns/native-compiler.mjs',
      1,
    )
  }

  if (schema === 'identityProgram') {
    return readsCompiler(value, IDENTITY_COMPILER, IDENTITY_MODULE, 1)
  }

  if (
    [
      'localArrayProgram',
      'stringBankProgram',
      'stringIndexProgram',
      'scalarProgram',
      'structuredProgram',
      'boundProgram',
      'scriptTokens',
    ].includes(schema)
  ) {
    const symbol = schema === 'scriptTokens' ? 'tokenizeErm' : 'compileErm'
    const direct = typescript.isIdentifier(parser) && parser.text === symbol
    if (!direct || !value.arguments.length) {
      return false
    }

    return trustedNamedImport(
      value.getSourceFile(),
      symbol,
      '../scripts/era-bridge/campaigns/parser.mjs',
    )
  }

  if (
    ['portraitTranslations', 'townDefinitions'].includes(schema) &&
    readsMergedRecords(value)
  ) {
    return true
  }

  return readsJsonData(value)
}

export function validFixture(target: string, call: RequiredCall): boolean {
  if (['mapPresses', 'battlePresses'].includes(call.arguments[1].text)) {
    return checksPressRecorders(target, call)
  }

  if (browserFixtureModule(target)) {
    return checksBrowserFixture(call, target)
  }

  if (call.arguments[1].text === 'receiverProgram') {
    const input = call.arguments[0]
    const direct =
      input.getText() === 'stringReceiversFixture()' &&
      target === 'tests/era-campaign-string-receivers.test.mts'

    return (
      direct &&
      trustedNamedImport(
        input.getSourceFile(),
        'stringReceiversFixture',
        '../work/browser-tests/wog-era3-string-receivers-cases.mjs',
      )
    )
  }

  const schema = TOWN_TESTS.get(target)
  if (schema === undefined) {
    return parsedFixture(call)
  }

  const [input, name] = call.arguments
  const source = input.getText()
  if (name.text === 'demolition' && target === CAVE) {
    return sameErasedModule(
      "JSON.parse(await readFile(nativePath, 'utf8'))",
      source,
    )
  }

  const command = schema === name.text

  return command && sameErasedModule('route.request().postDataJSON()', source)
}
