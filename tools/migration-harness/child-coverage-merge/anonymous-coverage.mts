// Anonymous V8 scripts have no source identity and cannot contribute any target
// counters. Only the exact observed validator shape in a bound ESLint/Ajv
// invocation may be explicitly accounted for. The shape does not prove origin.
import { createHash } from 'node:crypto'

import type {
  AnonymousProof,
  ScriptRecord,
} from './anonymous-coverage.types.mts'

export function anonymousProof(
  scripts: readonly ScriptRecord[],
  hasBoundLintContext: boolean,
): AnonymousProof[] {
  const anonymous = scripts.filter((script) => script.url === '')
  if (!anonymous.length) return []
  if (!hasBoundLintContext)
    throw new Error('anonymous script outside bound lint invocation')
  const ids = new Set<string>()
  return anonymous
    .map((script) => {
      const functions = script.functions
      if (
        typeof script.scriptId !== 'string' ||
        !/^\d+$/u.test(script.scriptId) ||
        ids.has(script.scriptId) ||
        scripts.filter((s) => s.scriptId === script.scriptId).length !== 1 ||
        !Array.isArray(functions) ||
        functions.length !== 3 ||
        functions.map((f) => f.functionName).join('|') !== '||validate'
      )
        throw new Error('unexpected anonymous validator shape')
      const [outer, inner, validator] = functions.map((f) => f.ranges?.[0])
      if (
        !outer ||
        !inner ||
        !validator ||
        outer.startOffset !== 0 ||
        inner.startOffset !== 1 ||
        inner.endOffset !== outer.endOffset - 1 ||
        validator.startOffset <= inner.startOffset ||
        validator.endOffset > inner.endOffset
      )
        throw new Error('unexpected anonymous validator boundaries')
      ids.add(script.scriptId)
      return {
        scriptId: script.scriptId,
        sha256: createHash('sha256')
          .update(JSON.stringify(script))
          .digest('hex'),
      }
    })
    .sort((a, b) => a.scriptId.localeCompare(b.scriptId))
}
