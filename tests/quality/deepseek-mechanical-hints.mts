import { sameErasedModule } from './check-erased-module.mts'
import { inferAssignmentAnnotations } from './infer-mechanical-assignments.mts'
import { inferCandidates } from './infer-mechanical-parameters.mts'
import {
  compilerDiagnostics,
  virtualProject,
} from './mechanical-typescript-project.mts'
import { portableTypeDiagnostic } from './type-diagnostic-paths.mts'

import type { CompilerOptions } from 'typescript'

import type {
  AnnotationHint,
  MechanicalHints,
} from './deepseek-mechanical-hints.types.mts'

const MAX_HINTS = 12

function annotationHints(
  original: string,
  candidate: string,
): AnnotationHint[] {
  const originalLines = original.split('\n')
  const candidateLines = candidate.split('\n')
  if (originalLines.length !== candidateLines.length) {
    return []
  }

  const hints = []
  for (const [index, before] of originalLines.entries()) {
    const after = candidateLines[index]
    if (after !== undefined && before !== after) {
      const line = index + 1
      if (
        portableTypeDiagnostic(before) !== before ||
        portableTypeDiagnostic(after) !== after
      ) {
        return []
      }

      hints.push({ line, before, after })
    }
  }

  return hints.length <= MAX_HINTS ? hints : []
}

function sameProgram(original: string, candidate: string): boolean {
  try {
    return sameErasedModule(original, candidate)
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error
    }

    return false
  }
}

export function mechanicalHints(
  files: ReadonlyMap<string, string>,
  options: CompilerOptions,
  baseline: ReadonlyMap<string, readonly string[]>,
): Map<string, MechanicalHints> {
  const inferred = inferCandidates(files, options)
  const initial = virtualProject(new Map([...files, ...inferred]), options)
  const checker = initial.getTypeChecker()
  for (const [filename, original] of files) {
    const source = initial.getSourceFile(filename)
    if (!source) {
      continue
    }

    const diagnostics = initial.getSemanticDiagnostics(source)
    const annotated = inferAssignmentAnnotations(source, checker, diagnostics)
    if (annotated !== original) {
      inferred.set(filename, annotated)
    }
  }

  const results = new Map<string, MechanicalHints>()
  if (inferred.size === 0) {
    return results
  }

  const project = virtualProject(new Map([...files, ...inferred]), options)
  const checked = compilerDiagnostics(project, new Set(inferred.keys()))
  for (const [filename, source] of inferred) {
    const original = files.get(filename)
    const previous = baseline.get(filename) ?? []
    const remainingDiagnostics = checked.get(filename) ?? []
    if (
      original === undefined ||
      remainingDiagnostics.length >= previous.length
    ) {
      continue
    }

    const annotations = annotationHints(original, source)
    if (annotations.length > 0 && sameProgram(original, source)) {
      results.set(filename, { annotations, remainingDiagnostics })
    }
  }

  return results
}
