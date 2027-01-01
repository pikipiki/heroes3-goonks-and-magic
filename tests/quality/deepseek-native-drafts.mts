import { testDiagnostic } from './deepseek-test-reads.mts'
import { relative } from 'node:path'
import { nativeDraft, WOG_CASE } from './deepseek-native-state.mts'

import {
  nativeBridgeDraft,
  nativePayloadDraft,
  nativeViewportDraft,
  bridgeDiagnostic,
  nativeCommandDraft,
} from './deepseek-native-bridge.mts'
import { browserOutputDraft, OUTPUT_ERROR } from './deepseek-browser-output.mts'
import {
  browserParameterDraft,
  digestParameterDraft,
  mediaTableDraft,
  browserAnnotationDiagnostic,
  scenarioParameterDraft,
  screenParameterDraft,
} from './deepseek-browser-parameters.mts'
import {
  browserErrorDraft,
  collectorDiagnostic,
} from './deepseek-browser-errors.mts'
import {
  journeyParameterDraft,
  retainBrowserParameters,
} from './deepseek-journey-parameters.mts'
import { nativeWaitDraft, waitDiagnostic } from './deepseek-native-waits.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'
import {
  compilerDiagnostics,
  virtualProject,
} from './mechanical-typescript-project.mts'

import type {
  BrowserDraft,
  DraftContext,
} from './deepseek-mechanical-hints.types.mts'
import type { CompilerOptions, Program } from 'typescript'

const DRAFT_STAGES = new Map([
  ['wait', nativeWaitDraft],
  ['errors', browserErrorDraft],
  ['scenario', scenarioParameterDraft],
  ['parameters', browserParameterDraft],
  ['journey', journeyParameterDraft],
  ['screen', screenParameterDraft],
  ['output', browserOutputDraft],
  ['command', nativeCommandDraft],
  ['bridge', nativeBridgeDraft],
  ['payload', nativePayloadDraft],
  ['viewport', nativeViewportDraft],
  ['digest', digestParameterDraft],
  ['mime', mediaTableDraft],
])
const OPTIONAL_STATE = "TS18048: 'goonkMobileState' is possibly 'undefined'."

function messages(diagnostics: readonly string[]): string[] {
  return diagnostics.map((message) => message.replace(/^.*?\): TS/u, 'TS'))
}

export function improvesState(
  before: readonly string[],
  after: readonly string[],
  stage = 'state',
): boolean {
  const remaining = messages(before)
  for (const message of messages(after)) {
    const position = remaining.indexOf(message)
    if (position === -1) {
      return false
    }

    remaining.splice(position, 1)
  }

  const expected = remaining.every((message) => {
    const bridge = stage === 'bridge' || stage === 'payload'
    const control = stage === 'command' || stage === 'viewport'
    if (bridge || control) {
      return bridgeDiagnostic(message, stage)
    }

    if (stage === 'output') {
      return message.startsWith(OUTPUT_ERROR)
    }

    if (stage === 'assignments' || stage === 'reads') {
      return testDiagnostic(stage, message)
    }

    if (stage === 'errors') {
      return collectorDiagnostic(message)
    }

    if (stage === 'wait') {
      return waitDiagnostic(message)
    }

    if (stage === 'state') {
      return message === OPTIONAL_STATE
    }

    return browserAnnotationDiagnostic(stage, message)
  })

  return remaining.length > 0 && expected
}

export function verifiedDrafts(
  files: ReadonlyMap<string, string>,
  drafts: Map<string, string>,
  context: DraftContext,
  errors: ReadonlyMap<string, readonly string[]>,
  stage: string,
): Map<string, BrowserDraft> {
  const sources = new Map(files)
  const residual = new Map(errors)
  const accepted = new Map<string, BrowserDraft>()
  const pending = [drafts]
  while (pending.length) {
    const group = pending.pop()
    if (!group) {
      break
    }

    const compatible = checkDraftGroup(sources, group, context, residual, stage)
    if (!compatible.size && group.size > 1) {
      const entries = [...group]
      const middle = Math.floor(entries.length / 2)

      pending.push(
        new Map(entries.slice(middle)),
        new Map(entries.slice(0, middle)),
      )
      continue
    }

    for (const [path, entry] of compatible) {
      sources.set(path, entry.source)
      residual.set(path, entry.diagnostics)
      accepted.set(path, entry)
    }
  }

  return accepted
}

function checkDraftGroup(
  files: ReadonlyMap<string, string>,
  drafts: Map<string, string>,
  context: DraftContext,
  errors: ReadonlyMap<string, readonly string[]>,
  stage: string,
): Map<string, BrowserDraft> {
  const results = new Map<string, BrowserDraft>()
  while (drafts.size) {
    const inputs = new Map([...files, ...drafts])
    const project = virtualProject(inputs, context.options, context.roots)
    const checked = compilerDiagnostics(project)
    let revised = false
    const previous = drafts.size
    results.clear()
    for (const [path, source] of drafts) {
      const baseline = errors.get(path) ?? []
      const diagnostics = checked.get(path) ?? []
      if (!improvesState(baseline, diagnostics, stage)) {
        const parameters = stage === 'journey' || stage === 'parameters'
        if (parameters && context.reference) {
          const tree = project.getSourceFile(path)
          const changes = retainBrowserParameters(
            stage,
            tree,
            messages(baseline),
            diagnostics,
          )
          const target = relative(context.reference.root, path)
          const original = context.reference.originals.get(path)
          const comparable = changes && original
          if (
            comparable &&
            !guardedMigrationDifference(original, changes, target)
          ) {
            drafts.set(path, changes)
            revised = true
            continue
          }
        }

        drafts.delete(path)
        continue
      }

      results.set(path, { source, diagnostics })
    }

    if (revised || previous !== drafts.size) {
      continue
    }

    const paths = new Set([...checked.keys(), ...errors.keys()])
    for (const path of paths) {
      if (drafts.has(path)) {
        continue
      }

      const baseline = JSON.stringify(errors.get(path) ?? [])
      const diagnostics = JSON.stringify(checked.get(path) ?? [])
      if (baseline !== diagnostics) {
        return new Map()
      }
    }

    return results
  }

  return new Map()
}

export function nativeDrafts(
  files: ReadonlyMap<string, string>,
  options: CompilerOptions,
  trees: Program,
  errors: ReadonlyMap<string, readonly string[]>,
  root: string,
): Map<string, BrowserDraft> {
  const drafts = new Map<string, string>()
  for (const [path, source] of files) {
    const tree = trees.getSourceFile(path)
    if (
      !tree ||
      !errors.get(path)?.some((message) => message.endsWith(OPTIONAL_STATE))
    ) {
      continue
    }

    const target = relative(root, path)
    if (WOG_CASE.test(target)) {
      continue
    }

    const draft = nativeDraft(tree, target)
    if (source !== draft) {
      drafts.set(path, draft)
    }
  }

  const context = {
    options,
    roots: trees.getRootFileNames(),
    reference: { originals: files, root },
  }
  const results = verifiedDrafts(files, drafts, context, errors, 'state')
  const sources = new Map(files)
  const residual = new Map(errors)
  for (const [stage, prepare] of DRAFT_STAGES) {
    const proposals = new Map<string, string>()
    for (const [path, entry] of results) {
      sources.set(path, entry.source)
      residual.set(path, entry.diagnostics)
    }

    for (const [path, source] of sources) {
      const target = relative(root, path)
      const proposal = prepare(source, target)
      const original = files.get(path)
      if (proposal === source || original === undefined) {
        continue
      }

      if (!guardedMigrationDifference(original, proposal, target)) {
        proposals.set(path, proposal)
      }
    }

    const typed = verifiedDrafts(sources, proposals, context, residual, stage)
    for (const [path, entry] of typed) {
      results.set(path, entry)
    }
  }

  return results
}
