import { battleSchema } from './battle-schema.mjs'
import { campaignCatalogueSchema } from './campaign-schema.mjs'
import { savedGamesSchema } from './saved-games-schema.mjs'
import { safeParse } from './schema.mjs'
const reported = new Set()
const placeOf = (path) =>
  path.map((step) => (typeof step === 'number' ? '#' : String(step))).join('.')
function report(problem) {
  if (reported.has(problem)) return
  reported.add(problem)
  reportError(new TypeError(`Unexpected engine state: ${problem}`))
}
function reportIssues(issues = []) {
  for (const { path, code } of issues) {
    report(`${placeOf(path)} (${code})`)
  }
}
export function checkBattleState(state) {
  reportIssues(safeParse(battleSchema, state).error?.issues)
}
export function readCampaignCatalogue(state) {
  const result = safeParse(campaignCatalogueSchema, state)
  reportIssues(result.error?.issues)
  return result.data ?? null
}
export function readSavedGames(state) {
  const result = safeParse(savedGamesSchema, state)
  reportIssues(result.error?.issues)
  return result.data ?? null
}
