interface ArtifactText {
  name: string
  description: string
  event: string
}
interface SourceText {
  name: string
  description: string
  quotedDescription?: boolean
}
interface TraitMetadata {
  id: number
  value: number
  class: string | null
  slot: string[]
  source: string
}
interface ArtifactTrait extends TraitMetadata, SourceText {
  rawClass: string
  quotedDescription: boolean
}
interface ArtifactIcon {
  width: number
  height: number
  rgba: Buffer
}
type IdentifierResolver = (index: number) => string | null | undefined
interface ArtifactImport {
  traits: readonly (TraitMetadata & Partial<SourceText>)[] | null
  language: Readonly<Record<number, Partial<ArtifactText>>>
  cfgs: Readonly<Record<number, string>>
  archive: { extract(name: string): Buffer | null }
  resolveSpell?: IdentifierResolver
  resolveCoreArtifact?: IdentifierResolver
  dailyConversions?: { bridgeVersion: 2; resolveCreature: IdentifierResolver }
  openingSummons?: { bridgeVersion: 1; resolveCreature: IdentifierResolver }
  spellCatalogue?: object
  fixedPowerOpeningSpellContract?: object
  aiPolicy?: string
  namespace?: string
  prefix?: string
}
type ImportReport =
  | { id: number; included: false; reason: string }
  | {
      id: number
      included: true
      key: string
      sourceTraits: string
      aiDecisions: unknown
      warnings: unknown
      textRepairs: string[]
      eventTextAvailable: boolean
    }
export function readArtifactTraits(
  text: string,
  options?: { source?: string; validateSentinels?: boolean },
): [ArtifactTrait, ...ArtifactTrait[]]
export function normalizeArtifactLanguage(
  trait: SourceText,
  language?: Partial<ArtifactText>,
): { text: ArtifactText; repairs: string[] }
export function parseJsonc(text: string): unknown
export function identifiersByIndex(
  configs: readonly object[],
): Map<number, string>
export function decodeArtifactIcon(
  bytes: Buffer,
  index: number,
): ArtifactIcon & { name: string }
export function encodePng(icon: ArtifactIcon): Buffer
export function scenarioIcon(icon: ArtifactIcon): ArtifactIcon
export function importNativeArtifacts(options: ArtifactImport): {
  definitions: Record<string, unknown>
  files: Map<string, Buffer>
  report: ImportReport[]
  runtimePolicy: {
    schemaVersion: 1
    creatures: Record<string, unknown>
    artifacts: Record<string, unknown>
  }
}
