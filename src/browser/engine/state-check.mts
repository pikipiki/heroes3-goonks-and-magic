import { battleSchema } from './battle-schema.mjs'
import { safeParse } from './schema.mjs'

const reported = new Set<string>()

const placeOf = (path: readonly PropertyKey[]) =>
  path.map((step) => (typeof step === 'number' ? '#' : String(step))).join('.')

function report(problem: string) {
  if (reported.has(problem)) return
  reported.add(problem)
  reportError(new TypeError(`Unexpected engine state: ${problem}`))
}

export function checkBattleState(state: unknown): void {
  const { error } = safeParse(battleSchema, state)
  for (const issue of error?.issues ?? [])
    report(`${placeOf(issue.path)} (${issue.code})`)
}
