import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { extname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { format, resolveConfig } from 'prettier'
import typescript from 'typescript'
import { z } from 'zod'

import {
  sameErasedJsxModule,
  sameErasedModule,
} from './check-erased-module.mts'
import { inferAssignmentAnnotations } from './infer-mechanical-assignments.mts'
import { inferCandidates } from './infer-mechanical-parameters.mts'
import { inferDictionaryAnnotations } from './infer-mechanical-dictionaries.mts'
import { inferTypeImports } from './infer-mechanical-type-imports.mts'
import { inferStyleAnnotations } from './infer-mechanical-style.mts'
import { inferVitestCaseTypes } from './infer-mechanical-test-cases.mts'
import {
  lintMechanicalCandidate,
  mechanicalLint,
} from './mechanical-candidate-lint.mts'

import {
  compilerDiagnostics,
  compilerOptions,
  virtualProject,
} from './mechanical-typescript-project.mts'

import type { CompilerOptions } from 'typescript'

export {
  checkVirtualTypescript,
  virtualProject,
} from './mechanical-typescript-project.mts'

const REPOSITORY = fileURLToPath(new URL('../..', import.meta.url))
const SCOPE_COMMAND = 'tests/quality/scope-reconcile.mjs'
const BATCH_SIZE = 50
const REPLACEMENT_SUFFIX = new Map([
  ['.cjs', '.cts'],
  ['.mjs', '.mts'],
  ['.jsx', '.tsx'],
])
const ACTIVE_SCOPE = z.object({
  active_source: z.array(z.string()),
  active_tool: z.array(z.string()),
  active_test: z.array(z.string()),
  design_prototype: z.array(z.string()),
})

function candidates(requested: readonly string[]): string[] {
  const serialized = execFileSync(
    process.execPath,
    [SCOPE_COMMAND, '--javascript-scope'],
    {
      cwd: REPOSITORY,
      encoding: 'utf8',
    },
  )
  const rawScope: unknown = JSON.parse(serialized)
  const scope = ACTIVE_SCOPE.parse(rawScope)
  const planned = [
    ...scope.active_source,
    ...scope.active_tool,
    ...scope.active_test,
    ...scope.design_prototype,
  ]
  const tooling =
    /^(?:scripts\/|tests\/|tools\/|work\/browser-tests\/|docs\/design-prototypes\/|docs\/ui-audit\/|prettier\.config)/u
  const supported = planned.filter((path) => {
    const supportedExtension = REPLACEMENT_SUFFIX.has(extname(path))

    return supportedExtension && tooling.test(path)
  })
  if (!requested.length) {
    return supported
  }

  const allowed = new Set(supported)
  for (const path of requested) {
    if (!allowed.has(path)) {
      throw new Error('The active migration inventory does not include ' + path)
    }
  }

  const uniquePaths = new Set(requested)

  return [...uniquePaths]
}

function replacement(path: string): string {
  const suffix = extname(path)
  const target = REPLACEMENT_SUFFIX.get(suffix)
  if (!target) {
    throw new Error('Unsupported JavaScript source: ' + path)
  }

  return resolve(REPOSITORY, path.slice(0, -suffix.length) + target)
}

function assertionsBeforeCompile(
  path: string,
  target: string,
  source: string,
): void {
  if (existsSync(target)) {
    throw new Error('The destination already exists for ' + path)
  }

  if (target.endsWith('.tsx')) {
    return
  }

  if (!sameErasedModule(source, source)) {
    throw new Error(
      'The mechanical rename cannot preserve executable code in ' + path,
    )
  }
}

function inferredCandidates(
  virtual: ReadonlyMap<string, string>,
  options: CompilerOptions,
): Map<string, string> {
  const annotated = inferCandidates(virtual, options)
  const inferred = new Map([...virtual, ...annotated])
  const initial = virtualProject(inferred, options)
  const initialChecker = initial.getTypeChecker()
  const localAnnotations = new Map<string, string>()
  for (const [filename] of inferred) {
    const source = initial.getSourceFile(filename)
    if (!source) {
      continue
    }

    const diagnostics = initial.getSemanticDiagnostics(source)
    const candidate = inferDictionaryAnnotations(
      source,
      initialChecker,
      diagnostics,
    )
    const annotated =
      candidate === source.text
        ? inferAssignmentAnnotations(source, initialChecker, diagnostics)
        : candidate
    const parsed =
      annotated === source.text
        ? source
        : typescript.createSourceFile(
            filename,
            annotated,
            typescript.ScriptTarget.Latest,
            true,
          )
    const localCandidate = inferVitestCaseTypes(parsed)
    if (localCandidate !== source.text) {
      localAnnotations.set(filename, localCandidate)
    }
  }

  const localSources = new Map([...inferred, ...localAnnotations])
  const localProject =
    localAnnotations.size === 0
      ? initial
      : virtualProject(localSources, options)
  const project = inferTypeImports(localProject, localSources)
  const checker = project.getTypeChecker()
  const changes = new Map<string, string>()
  for (const [filename, original] of virtual) {
    const parsed = project.getSourceFile(filename)
    if (!parsed) {
      continue
    }

    const testSupport = filename.startsWith(
      resolve(REPOSITORY, 'tests/quality') + '/',
    )
    const strictBeforeStyle =
      project.getSemanticDiagnostics(parsed).length === 0
    const needsStyle = testSupport && strictBeforeStyle
    const candidate = needsStyle
      ? inferStyleAnnotations(parsed, checker)
      : parsed.text
    if (candidate === original) {
      continue
    }

    try {
      const compare = filename.endsWith('.tsx')
        ? sameErasedJsxModule
        : sameErasedModule
      if (compare(original, candidate)) {
        changes.set(filename, candidate)
      }
    } catch (error) {
      if (!(error instanceof SyntaxError)) {
        throw error
      }
    }
  }

  return changes
}

async function formatCandidates(
  candidates: ReadonlyMap<string, string>,
  originals: ReadonlyMap<string, string>,
  diagnostics: Map<string, string[]>,
): Promise<Map<string, string>> {
  const formatted = new Map<string, string>()
  for (const [filename, source] of candidates) {
    if (diagnostics.has(filename)) {
      continue
    }

    const original = originals.get(filename)
    if (original === undefined) {
      throw new Error('Missing JavaScript predecessor for ' + filename)
    }

    const config = await resolveConfig(filename)
    const text = await format(source, { ...config, filepath: filename })
    const compare = filename.endsWith('.tsx')
      ? sameErasedJsxModule
      : sameErasedModule
    if (compare(original, text)) {
      formatted.set(filename, text)
    } else {
      diagnostics.set(filename, ['Formatting changed the executable syntax'])
    }
  }

  return formatted
}

async function typecheck(
  batch: readonly string[],
  options: CompilerOptions,
  annotate: boolean,
  verifyLint: boolean,
): Promise<{
  diagnostics: Map<string, string[]>
  annotations: Map<string, string>
}> {
  const virtual = new Map<string, string>()
  const results = new Map<string, string[]>()
  for (const path of batch) {
    const target = replacement(path)
    try {
      const source = readFileSync(resolve(REPOSITORY, path), 'utf8')
      assertionsBeforeCompile(path, target, source)
      virtual.set(target, source)
    } catch (error) {
      results.set(target, [String(error)])
    }
  }

  const annotations = annotate
    ? inferredCandidates(virtual, options)
    : new Map<string, string>()
  const candidates = new Map([...virtual, ...annotations])
  const project = virtualProject(candidates, options)
  const checked = compilerDiagnostics(project)
  const diagnostics = new Map([...results, ...checked])
  if (!verifyLint) {
    return { diagnostics, annotations }
  }

  const formatted = await formatCandidates(candidates, virtual, diagnostics)
  const lintProject = virtualProject(
    new Map([...candidates, ...formatted]),
    options,
  )
  const lint = mechanicalLint(REPOSITORY, lintProject)
  for (const path of batch) {
    const target = replacement(path)
    const text = formatted.get(target)
    if (text !== undefined) {
      const name = relative(REPOSITORY, target)
      const problems = await lintMechanicalCandidate(
        lint,
        path,
        name,
        text,
        virtual.get(target),
      )
      if (problems.length > 0) {
        diagnostics.set(target, problems)
      }
    }
  }

  return { diagnostics, annotations: formatted }
}

async function main(requested: readonly string[]): Promise<void> {
  const annotate = requested.includes('--annotate')
  const verifyLint = requested.includes('--lint')
  const flags = new Set(['--annotate', '--lint'])
  const paths = requested.filter((path) => !flags.has(path))
  const selected = candidates(paths)
  const options = compilerOptions()
  for (let start = 0; start < selected.length; start += BATCH_SIZE) {
    const batch = selected.slice(start, start + BATCH_SIZE)
    const { diagnostics, annotations } = await typecheck(
      batch,
      options,
      annotate,
      verifyLint,
    )
    for (const path of batch) {
      const target = replacement(path)
      const messages = diagnostics.get(target) ?? []
      const result = {
        source: path,
        target: relative(REPOSITORY, target),
        diagnostics: messages,
        candidate: messages.length === 0 ? annotations.get(target) : undefined,
      }
      process.stdout.write(JSON.stringify(result) + '\n')
    }
  }
}

const entry = resolve(process.argv[1] ?? '')
if (entry === fileURLToPath(import.meta.url)) {
  await main(process.argv.slice(2))
}
