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
import type { BattleReport } from './battle-result-schema.mjs'
import type { BlacksmithState } from './blacksmith-schema.mjs'
import type { CampaignCatalogueState } from './campaign-schema.mjs'
import type { CampaignScreenData } from './campaign-setup-schema.mjs'
import type { BuilderTown } from './cave-builder-schema.mjs'
import type { GameMenuState } from './game-menu-schema.mjs'
import type { HillFortState } from './hill-fort-schema.mjs'
import type { LobbyState } from './lobby-schema.mjs'
import type { MageGuildState } from './mage-guild-schema.mjs'
import type { MarketState } from './market-schema.mjs'
import type { MithrilState } from './mithril-schema.mjs'
import type { OnlineLoginData } from './online-login-schema.mjs'
import type { ProgressionState } from './progression-schema.mjs'
import type { RecruitmentHallState } from './recruitment-hall-schema.mjs'
import type { SavedGamesState } from './saved-games-schema.mjs'
import type { SchemaOf } from './schema.mjs'
import type { SpellbookState } from './spellbook-schema.mjs'
import type { TavernState } from './tavern-schema.mjs'
import type { ThievesGuildState } from './thieves-guild-schema.mjs'
import type { TroopDeploymentPayload } from './troop-deployment-schema.mjs'
import type { WeeklyRecruitsState } from './weekly-recruits-schema.mjs'

interface Issue {
  readonly path: readonly PropertyKey[]
  readonly code?: string | undefined
}

const reported = new Set<string>()

const placeOf = (path: readonly PropertyKey[]) =>
  path.map((step) => (typeof step === 'number' ? '#' : String(step))).join('.')

function report(problem: string) {
  if (reported.has(problem)) return

  reported.add(problem)
  reportError(new TypeError(`Unexpected engine state: ${problem}`))
}

function reportIssues(issues: readonly Issue[] = []): void {
  for (const { path, code } of issues) {
    report(`${placeOf(path)} (${code})`)
  }
}

export function checkBattleState(state: unknown): void {
  reportIssues(safeParse(battleSchema, state).error?.issues)
}

function readScreen<State>(
  schema: SchemaOf<State>,
  state: unknown,
): State | null {
  const result = safeParse(schema, state)
  reportIssues(result.error?.issues)

  return result.data ?? null
}

export function readBuilderTown(state: unknown): BuilderTown | null {
  return readScreen(builderTownSchema, state)
}

export function readBattleResult(state: unknown): BattleReport | null {
  return readScreen(battleResultSchema, state)
}

export function readCampaignCatalogue(
  state: unknown,
): CampaignCatalogueState | null {
  return readScreen(campaignCatalogueSchema, state)
}

export function readCampaignSetup(state: unknown): CampaignScreenData | null {
  return readScreen(campaignScreenSchema, state)
}

export function readSavedGames(state: unknown): SavedGamesState | null {
  return readScreen(savedGamesSchema, state)
}

export function readLobby(state: unknown): LobbyState | null {
  return readScreen(lobbySchema, state)
}

export function readGameMenu(state: unknown): GameMenuState | null {
  return readScreen(gameMenuSchema, state)
}

export function readMageGuild(state: unknown): MageGuildState | null {
  return readScreen(mageGuildSchema, state)
}

export function readMarket(state: unknown): MarketState | null {
  return readScreen(marketSchema, state)
}

export function readOnlineLogin(state: unknown): OnlineLoginData | null {
  return readScreen(onlineLoginSchema, state)
}

export function readThievesGuild(state: unknown): ThievesGuildState | null {
  return readScreen(thievesGuildSchema, state)
}

export function readBlacksmith(state: unknown): BlacksmithState | null {
  return readScreen(blacksmithSchema, state)
}

export function readTavern(state: unknown): TavernState | null {
  return readScreen(tavernSchema, state)
}

export function readMithril(state: unknown): MithrilState | null {
  return readScreen(mithrilSchema, state)
}

export function readHillFort(state: unknown): HillFortState | null {
  return readScreen(hillFortSchema, state)
}

export function readWeeklyRecruits(state: unknown): WeeklyRecruitsState | null {
  return readScreen(weeklyRecruitsSchema, state)
}

export function readSpellbook(state: unknown): SpellbookState | null {
  return readScreen(spellbookSchema, state)
}

export function readProgression(state: unknown): ProgressionState | null {
  return readScreen(progressionSchema, state)
}

export function readRecruitmentHall(
  state: unknown,
): RecruitmentHallState | null {
  return readScreen(recruitmentHallSchema, state)
}

export function readTroopDeployment(
  state: unknown,
): TroopDeploymentPayload | null {
  if (state === undefined || state === null) {
    return null
  }

  return readScreen(troopDeploymentSchema, state)
}
