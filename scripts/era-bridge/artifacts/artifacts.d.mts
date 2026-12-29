type ArtifactPropertyKind = 'native' | 'adapter' | 'ai-adapter' | 'unsupported'

interface ArtifactProperty {
  readonly source: string
  readonly line: number
  readonly key: string
  readonly value: number | readonly number[]
  readonly kind: Exclude<ArtifactPropertyKind, 'unsupported'>
}

interface ArtifactDiagnostic {
  readonly code: string
  readonly source?: string
  readonly line?: number
  readonly key?: string
  readonly kind?: string
  readonly id?: number
  readonly firstLine?: number
  readonly message?: string
  readonly severity?: 'warning'
}

interface ArtifactParseOptions {
  readonly source?: string
  readonly duplicates?: string
}

type ArtifactResolver = (id: number) => string | null | undefined

export interface ArtifactCompileOptions extends ArtifactParseOptions {
  readonly id: number
  readonly text?: string
  readonly resolveSpell?: ArtifactResolver
  readonly resolveCreature?: ArtifactResolver
  readonly resolveArtifact?: ArtifactResolver
  readonly authorizeAdapters?: readonly string[]
  readonly aiPolicy?: 'require-era-equivalence' | 'native-vcmi'
  readonly spellCatalogue?: readonly { id: number; level: number }[]
  readonly fixedPowerOpeningSpellContract?:
    | 'source-fixed50-global-v1'
    | 'source-fixed50-mine-v1'
    | 'source-mass-hypnotize253-v1'
  readonly includeSpecials?: boolean
  readonly includeCombination?: boolean
}

interface ArtifactBonus {
  readonly type: string
  readonly val?: number
  readonly subtype?: string
  readonly addInfo?: readonly number[]
  readonly stacking?: string
}

interface ArtifactPatch {
  readonly bonuses: Readonly<Record<string, ArtifactBonus | undefined>>
  readonly components?: readonly (string | null)[]
}

interface ArtifactAdapter {
  readonly kind: string
  readonly [field: string]: unknown
}

interface ArtifactCompilation {
  readonly id: number
  readonly aiDecisions: readonly {
    readonly policy: 'native-vcmi'
    readonly source: string
    readonly line: number
    readonly eraTokens: number | readonly number[]
    readonly semantics: string
    readonly evidence: string
  }[]
  readonly patch: ArtifactPatch | null
  readonly nativePreview: ArtifactPatch
  readonly adapters: readonly ArtifactAdapter[]
  readonly diagnostics: readonly ArtifactDiagnostic[]
  readonly properties: readonly ArtifactProperty[]
}

export type ArtifactCompileResult = ArtifactCompilation &
  (
    | { readonly ok: true; readonly patch: ArtifactPatch }
    | { readonly ok: false; readonly patch: null }
  )

interface ArtifactGraphics {
  readonly image: string
  readonly map: string
  readonly scenarioBonus: string
}

interface BaseArtifact {
  readonly type: readonly ('HERO' | 'CREATURE' | 'COMMANDER')[]
  readonly class: 'SPECIAL' | 'TREASURE' | 'MINOR' | 'MAJOR' | 'RELIC'
  readonly value: number
  readonly text: {
    readonly name: string
    readonly description: string
    readonly event: string
  }
  readonly graphics?: ArtifactGraphics
  readonly bonuses?: Readonly<Record<string, unknown>>
  readonly components?: readonly string[]
}

interface ArtifactDefinitionOptions<
  Artifact extends BaseArtifact,
> extends ArtifactCompileOptions {
  readonly baseArtifact?: Artifact
  readonly resolveAssets?: (id: number) => ArtifactGraphics | null | undefined
}

type ArtifactDefinition<Artifact> = Omit<
  Artifact,
  'graphics' | 'bonuses' | 'components'
> &
  Omit<ArtifactPatch, 'bonuses'> & {
    readonly graphics: ArtifactGraphics
    readonly bonuses: Readonly<Record<string, unknown>>
  }

export const COMBINATIONS: Readonly<
  Record<number, readonly number[] | undefined>
>
export const SPECIALS: Readonly<Record<number, readonly string[] | undefined>>

export function propertyKind(key: string): ArtifactPropertyKind

export function parseArtifactCfg(
  text: string,
  options?: ArtifactParseOptions,
): {
  readonly entries: readonly ArtifactProperty[]
  readonly diagnostics: readonly ArtifactDiagnostic[]
}

export function compileArtifact(
  options: ArtifactCompileOptions,
): ArtifactCompileResult

export function compileArtifactDefinition<Artifact extends BaseArtifact>(
  options: ArtifactDefinitionOptions<Artifact>,
): ArtifactCompilation &
  (
    | { readonly ok: true; readonly definition: ArtifactDefinition<Artifact> }
    | { readonly ok: false; readonly definition: null }
  )
