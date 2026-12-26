import { battleResultSchema } from './battle-result-schema.mjs'
import { battleSchema } from './battle-schema.mjs'
import { blacksmithSchema } from './blacksmith-schema.mjs'
import { campaignCatalogueSchema } from './campaign-schema.mjs'
import { campaignScreenSchema } from './campaign-setup-schema.mjs'
import { builderTownSchema } from './cave-builder-schema.mjs'
import { gameMenuSchema } from './game-menu-schema.mjs'
import { hillFortSchema } from './hill-fort-schema.mjs'
import { lobbySchema } from './lobby-schema.mjs'
import { mageGuildSchema } from './mage-guild-schema.mjs'
import { marketSchema } from './market-schema.mjs'
import { mithrilSchema } from './mithril-schema.mjs'
import { onlineLoginSchema } from './online-login-schema.mjs'
import { progressionSchema } from './progression-schema.mjs'
import { recruitmentHallSchema } from './recruitment-hall-schema.mjs'
import { savedGamesSchema } from './saved-games-schema.mjs'
import { safeParse } from './schema.mjs'
import { spellbookSchema } from './spellbook-schema.mjs'
import { tavernSchema } from './tavern-schema.mjs'
import { thievesGuildSchema } from './thieves-guild-schema.mjs'
import { troopDeploymentSchema } from './troop-deployment-schema.mjs'
import { weeklyRecruitsSchema } from './weekly-recruits-schema.mjs'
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
function readScreen(schema, state) {
  const result = safeParse(schema, state)
  reportIssues(result.error?.issues)
  return result.data ?? null
}
export function readBuilderTown(state) {
  return readScreen(builderTownSchema, state)
}
export function readBattleResult(state) {
  return readScreen(battleResultSchema, state)
}
export function readCampaignCatalogue(state) {
  return readScreen(campaignCatalogueSchema, state)
}
export function readCampaignSetup(state) {
  return readScreen(campaignScreenSchema, state)
}
export function readSavedGames(state) {
  return readScreen(savedGamesSchema, state)
}
export function readLobby(state) {
  return readScreen(lobbySchema, state)
}
export function readGameMenu(state) {
  return readScreen(gameMenuSchema, state)
}
export function readMageGuild(state) {
  return readScreen(mageGuildSchema, state)
}
export function readMarket(state) {
  return readScreen(marketSchema, state)
}
export function readOnlineLogin(state) {
  return readScreen(onlineLoginSchema, state)
}
export function readThievesGuild(state) {
  return readScreen(thievesGuildSchema, state)
}
export function readBlacksmith(state) {
  return readScreen(blacksmithSchema, state)
}
export function readTavern(state) {
  return readScreen(tavernSchema, state)
}
export function readMithril(state) {
  return readScreen(mithrilSchema, state)
}
export function readHillFort(state) {
  return readScreen(hillFortSchema, state)
}
export function readWeeklyRecruits(state) {
  return readScreen(weeklyRecruitsSchema, state)
}
export function readSpellbook(state) {
  return readScreen(spellbookSchema, state)
}
export function readProgression(state) {
  return readScreen(progressionSchema, state)
}
export function readRecruitmentHall(state) {
  return readScreen(recruitmentHallSchema, state)
}
export function readTroopDeployment(state) {
  if (state === undefined || state === null) {
    return null
  }
  return readScreen(troopDeploymentSchema, state)
}
