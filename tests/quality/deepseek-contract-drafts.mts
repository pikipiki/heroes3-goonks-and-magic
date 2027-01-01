import { basename, relative } from 'node:path'

import typescript from 'typescript'

import { guardedMigrationDifference } from './migration-narrowing-guards.mts'
import {
  compilerDiagnostics,
  virtualProject,
} from './mechanical-typescript-project.mts'

import type {
  BrowserDraft,
  DraftContext,
} from './deepseek-mechanical-hints.types.mts'
import type { FunctionDeclaration, SourceFile } from 'typescript'

function annotateFunction(
  body: FunctionDeclaration,
  signatures: FunctionDeclaration[],
): string | undefined {
  const declaration = signatures.at(-1)
  if (!body.name || !declaration?.type) {
    return undefined
  }

  if (body.type || body.typeParameters) {
    return undefined
  }

  if (body.parameters.length !== declaration.parameters.length) {
    return undefined
  }

  const parameters = []
  for (const [index, parameter] of body.parameters.entries()) {
    const contract = declaration.parameters[index]
    if (!contract?.type || parameter.type) {
      return undefined
    }

    if (
      Boolean(contract.dotDotDotToken) !== Boolean(parameter.dotDotDotToken)
    ) {
      return undefined
    }

    const needsQuestionMark = contract.questionToken && !parameter.initializer
    const optional = needsQuestionMark ? '?' : ''
    const label = parameter.name.getText()
    const typed = label + optional + ': ' + contract.type.getText()
    const offset = parameter.name.getStart() - parameter.getStart()
    const original = parameter.getText()
    parameters.push(
      original.slice(0, offset) + typed + original.slice(offset + label.length),
    )
  }

  const variables = declaration.typeParameters?.map((parameter) =>
    parameter.getText(),
  )
  const generic = variables ? '<' + variables.join(', ') + '>' : ''
  const prefix = body.getText().slice(0, body.name.end - body.getStart())
  const signature =
    prefix +
    generic +
    '(' +
    parameters.join(', ') +
    '): ' +
    declaration.type.getText()
  const overloads =
    signatures.length > 1 ? signatures.map((entry) => entry.getText()) : []
  const implementation = signature + ' ' + body.body?.getText()

  return [...overloads, implementation].join('\n')
}

function contractHeader(
  contract: SourceFile,
  moduleName: string,
): string | undefined {
  const lines = []
  let hasTypes = false
  for (const entry of contract.statements) {
    if (
      typescript.isImportDeclaration(entry) &&
      entry.importClause?.isTypeOnly
    ) {
      const target = entry.moduleSpecifier
      if (typescript.isStringLiteral(target) && target.text === moduleName) {
        hasTypes = true
      }

      lines.push(entry.getText())
    } else if (typescript.isExportDeclaration(entry) && entry.isTypeOnly) {
      lines.push(entry.getText())
    } else if (typescript.isFunctionDeclaration(entry)) {
      if (entry.body) {
        return undefined
      }
    } else if (!typescript.isVariableStatement(entry)) {
      return undefined
    }
  }

  return hasTypes ? lines.join('\n') : undefined
}

export function contractDraft(
  filename: string,
  original: string,
  definition: string,
): string | undefined {
  const contract = typescript.createSourceFile(
    filename,
    definition,
    typescript.ScriptTarget.Latest,
    true,
  )
  const moduleName = './' + basename(filename, '.mts') + '.types.mts'
  const header = contractHeader(contract, moduleName)
  if (!header) {
    return undefined
  }

  const tree = typescript.createSourceFile(
    filename,
    original,
    typescript.ScriptTarget.Latest,
    true,
  )
  const imports = tree.statements.filter(typescript.isImportDeclaration)
  const position = imports.at(-1)?.end ?? 0
  const declarations = contract.statements.filter(
    typescript.isFunctionDeclaration,
  )
  let source = original
  for (const entry of [...tree.statements].reverse()) {
    if (!typescript.isFunctionDeclaration(entry) || !entry.body) {
      continue
    }

    const signatures = declarations.filter(
      (signature) => signature.name?.text === entry.name?.text,
    )
    const replacement = annotateFunction(entry, signatures)
    if (replacement) {
      source =
        source.slice(0, entry.getStart()) +
        replacement +
        source.slice(entry.end)
    }
  }

  if (source === original) {
    return undefined
  }

  const draft =
    source.slice(0, position) + '\n' + header + '\n' + source.slice(position)

  return draft
}

export function applyContracts(
  files: ReadonlyMap<string, string>,
  drafts: Map<string, BrowserDraft>,
  context: DraftContext,
  root: string,
  readContract: (filename: string) => string | undefined,
): void {
  const sources = new Map(files)
  for (const [path, entry] of drafts) {
    sources.set(path, entry.source)
  }

  const proposals = new Map<string, string>()
  for (const [path, original] of files) {
    const filename = relative(root, path)
    if (!/^work\/browser-tests\/[a-z\d-]+\.mts$/u.test(filename)) {
      continue
    }

    const definition = readContract(filename.replace(/\.mts$/u, '.d.mts'))
    if (!definition || !original) {
      continue
    }

    const draft = contractDraft(filename, original, definition)
    if (draft && !guardedMigrationDifference(original, draft, filename)) {
      proposals.set(path, draft)
    }
  }

  if (!proposals.size) {
    return
  }

  const before = compilerDiagnostics(
    virtualProject(sources, context.options, context.roots),
  )
  const combined = new Map([...sources, ...proposals])
  const after = compilerDiagnostics(
    virtualProject(combined, context.options, context.roots),
  )
  for (const path of proposals.keys()) {
    const previous = before.get(path) ?? []
    const remaining = after.get(path) ?? []
    if (remaining.length >= previous.length) {
      return
    }
  }

  for (const [path, messages] of after) {
    if (proposals.has(path)) {
      continue
    }

    const previous = before.get(path) ?? []
    if (JSON.stringify(messages) !== JSON.stringify(previous)) {
      return
    }
  }

  for (const [path, source] of proposals) {
    const diagnostics = after.get(path) ?? []
    drafts.set(path, { source, diagnostics })
  }
}
