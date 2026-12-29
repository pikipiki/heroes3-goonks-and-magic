interface SpellCatalogEntry {
  eraId: number
  level: number
  schoolBits: number
  flags: number
  nativeId?: string
  nativeSpecial?: boolean
}

interface SpellOptions {
  spellCatalog?: readonly SpellCatalogEntry[]
  resolveSpell?: (spellId: number) => unknown
}

interface TroopLayout {
  attackerUnits: number[]
  defenderUnits: number[]
}

interface CompiledLayout extends TroopLayout {
  obstaclesAllowed: false
  tacticsAllowed: false
}

interface PlacementOptions {
  layoutId: string
  baseLayout: TroopLayout
}

interface TroopPlacement {
  layoutId: string
  layout: CompiledLayout
  settingsPatch: { combat: { layouts: Record<string, CompiledLayout> } }
}

interface AppearanceOptions {
  resolveAnimation?: (name: string) => unknown
}

interface BankAppearance {
  chances: number[]
  animations: string[]
}

export function compileEraSpellFilters(
  spells: unknown,
  options?: SpellOptions,
): (string | { anyOf: string[] })[]
export function compileEraTroopPlacement(
  source: unknown,
  options?: PlacementOptions,
): TroopPlacement
export function compileEraAppearancePolicy(
  bank: unknown,
  options?: AppearanceOptions,
): BankAppearance
export function compileEraBankRmg(bank: unknown): {
  value: number
  rarity: number
}
