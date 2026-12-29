import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { basename, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from '@babel/parser'
import { z } from 'zod'
import typescript from './node_modules/typescript/lib/typescript.js'
import { vitestFixtureSpecifier } from './rewrite-migration-imports.mts'

import type {
  Expression,
  SourceFile,
  TransformationContext,
  Visitor,
} from './node_modules/typescript/lib/typescript.js'

function normalizedImport(
  specifier: Expression,
  replacements: ReadonlyMap<string, string>,
): Expression {
  if (!typescript.isStringLiteral(specifier)) {
    return specifier
  }

  const original = replacements.get(specifier.text) ?? specifier.text

  return typescript.factory.createStringLiteral(original)
}

function normalizeModule(
  source: string,
  replacements: ReadonlyMap<string, string>,
  preserveJsx = false,
): string {
  const tree = typescript.createSourceFile(
    preserveJsx ? 'erased.jsx' : 'erased.mjs',
    source,
    typescript.ScriptTarget.Latest,
    true,
    preserveJsx ? typescript.ScriptKind.JSX : typescript.ScriptKind.JS,
  )

  function apply(
    context: TransformationContext,
  ): (module: SourceFile) => SourceFile {
    const visit: Visitor = (node) => {
      if (typescript.isImportDeclaration(node)) {
        const path = normalizedImport(node.moduleSpecifier, replacements)

        return context.factory.updateImportDeclaration(
          node,
          node.modifiers,
          node.importClause,
          path,
          node.attributes,
        )
      }

      if (typescript.isExportDeclaration(node) && node.moduleSpecifier) {
        const path = normalizedImport(node.moduleSpecifier, replacements)

        return context.factory.updateExportDeclaration(
          node,
          node.modifiers,
          node.isTypeOnly,
          node.exportClause,
          path,
          node.attributes,
        )
      }

      if (
        replacements.size > 0 &&
        typescript.isCallExpression(node) &&
        (node.expression.kind === typescript.SyntaxKind.ImportKeyword ||
          vitestFixtureSpecifier(node, tree))
      ) {
        const [specifier, ...options] = node.arguments

        if (specifier) {
          const path = normalizedImport(specifier, replacements)
          const argumentsList = [path, ...options]

          const call = context.factory.updateCallExpression(
            node,
            node.expression,
            node.typeArguments,
            argumentsList,
          )

          return typescript.visitEachChild(call, visit, context)
        }
      }

      return typescript.visitEachChild(node, visit, context)
    }

    return (module) => typescript.visitEachChild(module, visit, context)
  }

  const transformed = typescript.transform(tree, [apply])

  try {
    const [module] = transformed.transformed
    if (!module) {
      throw new Error('Missing module after import normalization.')
    }

    const printer = typescript.createPrinter({
      newLine: typescript.NewLineKind.LineFeed,
    })

    return printer.printFile(module)
  } finally {
    transformed.dispose()
  }
}

const FORMATTING_KEYS = new Set([
  'start',
  'end',
  'loc',
  'extra',
  'leadingComments',
  'trailingComments',
  'innerComments',
])

function isAstNode(value: unknown): value is { readonly type: unknown } {
  const hasProperties = typeof value === 'object' && value !== null

  return hasProperties && 'type' in value
}

function normalizeGrouping(value: unknown): unknown {
  if (!isAstNode(value) || value.type !== 'ParenthesizedExpression') {
    return value
  }

  if (!('expression' in value) || !isAstNode(value.expression)) {
    return value
  }

  const expression = value.expression
  const keepEvaluation =
    expression.type === 'BinaryExpression' ||
    expression.type === 'AssignmentExpression' ||
    expression.type === 'ConditionalExpression' ||
    expression.type === 'ArrayExpression' ||
    expression.type === 'JSXElement' ||
    expression.type === 'JSXFragment'

  return keepEvaluation ? expression : value
}

const JSX_INDENTATION = /^[\t\r\n ]*[\r\n][\t\r\n ]*$/u

function renderedJsxChild(child: unknown): boolean {
  const jsxText = isAstNode(child) && child.type === 'JSXText'
  if (!jsxText || !('value' in child)) {
    return true
  }

  return typeof child.value !== 'string' || !JSX_INDENTATION.test(child.value)
}

function executableTree(normalized: string): string {
  const parsed = parse(normalized, {
    sourceType: 'module',
    plugins: ['jsx'],
    createParenthesizedExpressions: true,
  })
  const { program, comments } = parsed

  return JSON.stringify({ program, comments }, (property, value: unknown) => {
    if (FORMATTING_KEYS.has(property)) {
      return undefined
    }

    if (property === 'children' && Array.isArray(value)) {
      const children: readonly unknown[] = value

      return children.filter(renderedJsxChild)
    }

    return normalizeGrouping(value)
  })
}

export function sameErasedModule(
  original: string,
  candidate: string,
  imports: ReadonlyMap<string, string> = new Map(),
): boolean {
  const stripped = stripTypeScriptTypes(candidate, { mode: 'strip' })
  const baseline = normalizeModule(original, new Map())
  const normalized = normalizeModule(stripped, imports)

  return executableTree(baseline) === executableTree(normalized)
}

function eraseJsxTypes(source: string): string {
  const { outputText, diagnostics } = typescript.transpileModule(source, {
    fileName: 'erased.tsx',
    reportDiagnostics: true,
    compilerOptions: {
      target: typescript.ScriptTarget.ESNext,
      module: typescript.ModuleKind.ESNext,
      jsx: typescript.JsxEmit.Preserve,
      verbatimModuleSyntax: true,
      erasableSyntaxOnly: true,
    },
  })
  const error = diagnostics?.find(
    (diagnostic) => diagnostic.category === typescript.DiagnosticCategory.Error,
  )
  if (error) {
    throw new SyntaxError(
      typescript.flattenDiagnosticMessageText(error.messageText, '\n'),
    )
  }

  return outputText
}

export function sameErasedJsxModule(
  original: string,
  candidate: string,
  imports: ReadonlyMap<string, string> = new Map(),
): boolean {
  const baseline = normalizeModule(eraseJsxTypes(original), new Map(), true)
  const normalized = normalizeModule(eraseJsxTypes(candidate), imports, true)

  return executableTree(baseline) === executableTree(normalized)
}

const testAssertion = z.object({
  fullName: z.string(),
  status: z.string(),
})
const testReport = z.object({
  testResults: z.array(
    z.object({
      name: z.string(),
      assertionResults: z.array(testAssertion),
    }),
  ),
})

function outcomes(reportPath: string, testPath: string): string[] {
  const report: unknown = JSON.parse(readFileSync(reportPath, 'utf8'))
  const { testResults } = testReport.parse(report)
  const filename = basename(testPath)
  const matching = testResults.filter(({ name }) => basename(name) === filename)
  const [record] = matching
  if (!record || matching.length !== 1) {
    throw new Error(`The report must contain one entry for ${filename}.`)
  }

  const assertions = record.assertionResults.map(
    ({ fullName, status }) => `${status} ${fullName}`,
  )
  assertions.sort()

  return assertions
}

function proveEqualTestOutcomes(
  baselineReport: string,
  candidateReport: string,
  originalPath: string,
  candidatePath: string,
): void {
  const baseline = outcomes(baselineReport, originalPath)
  const candidate = outcomes(candidateReport, candidatePath)
  const passed =
    baseline.length > 0 && candidate.every((test) => test.startsWith('passed '))
  const same = JSON.stringify(baseline) === JSON.stringify(candidate)
  if (!passed || !same) {
    throw new Error('The TypeScript candidate must pass the same tests.')
  }
}

function approvedImports(): Map<string, string> {
  const serialized = process.env['GOONK_ERASURE_IMPORTS'] ?? '{}'
  const parsed: unknown = JSON.parse(serialized)
  const approved = z.record(z.string(), z.string()).parse(parsed)

  const approvals = Object.entries(approved)
  const replacements = new Map(approvals)

  return replacements
}

const [, , originalPath, candidatePath, baselineReport, candidateReport] =
  process.argv
const invokedDirectly =
  resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)

if (invokedDirectly) {
  const pairedReports = Boolean(baselineReport) === Boolean(candidateReport)
  const missingPaths = !originalPath || !candidatePath
  if (missingPaths || !pairedReports) {
    throw new Error(
      'Usage: check-erased-module.mts ORIGINAL.mjs CANDIDATE.mts [BASELINE_REPORT CANDIDATE_REPORT]',
    )
  }

  const original = readFileSync(originalPath, 'utf8')
  const candidate = readFileSync(candidatePath, 'utf8')

  const compare = candidatePath.endsWith('.tsx')
    ? sameErasedJsxModule
    : sameErasedModule
  if (!compare(original, candidate, approvedImports())) {
    console.error('The TypeScript candidate changes the executable source.')
    process.exitCode = 1
  } else if (baselineReport && candidateReport) {
    if (baselineReport.endsWith('.tap') && candidateReport.endsWith('.tap')) {
      const { sameNodeTestOutcomes } =
        await import('./mechanical-node-outcomes.mts')
      const baselineTap = readFileSync(baselineReport, 'utf8')
      const candidateTap = readFileSync(candidateReport, 'utf8')
      if (!sameNodeTestOutcomes(baselineTap, candidateTap)) {
        throw new Error(
          'The TypeScript candidate must pass the same Node tests.',
        )
      }
    } else {
      proveEqualTestOutcomes(
        baselineReport,
        candidateReport,
        originalPath,
        candidatePath,
      )
    }
  }
}
