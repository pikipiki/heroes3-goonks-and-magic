interface Ability {
  type: string
  subtype?: string
  val: number
}

export interface DwellingDefinition {
  abilities: Record<string, Ability>
}

export interface DwellingServices {
  runtime: { armySpellCost?: Record<string, never> }
  consumed: string[]
  evidence: { source: string; spell?: number; chance?: number }[]
  pending: { code: string; sourceId: number; services: string[] }[]
}

export function compileDwellingExtraServices(
  identifier: number,
  fields: Record<string, number>,
  target: string,
  definition: DwellingDefinition,
): DwellingServices
