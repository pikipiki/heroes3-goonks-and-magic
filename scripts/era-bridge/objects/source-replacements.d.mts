interface ObjectIdentity {
  readonly group: string
  readonly type: string
}

type ObjectResolver = (
  sourceType: number,
  sourceSubtype: number,
) => ObjectIdentity | null

interface SourceSelection {
  readonly sourceRoot: string
  readonly resolveObject: ObjectResolver
  readonly privateSelection?: readonly string[]
  readonly admissionEvidence?: {
    readonly passed: boolean
    readonly nativeValidated: boolean
    readonly sourceProgramSha256: string
    readonly engineSha256: string
    readonly dayOneOnly: boolean
    readonly saveReloadIdempotent: boolean
    readonly shared143NativeValidated: boolean
  }
}

interface ReplacementRule {
  readonly slot: number
  readonly sourceType: number
  readonly sourceSubtype: number
  readonly source: ObjectIdentity | null
  readonly percentage: number
  readonly xOffset: number
}

interface ReplacementPlan {
  readonly sourceKey: string
  readonly parameterId: string
  readonly targetSourceType: number
  readonly targetSourceSubtype: number
  readonly target: ObjectIdentity | null
  readonly enabled: boolean
  readonly allowRandomMap: boolean
  readonly functionMultiplicity: number
  readonly rules: readonly [ReplacementRule, ...ReplacementRule[]]
}

interface SourceRecord {
  readonly file: string
  readonly sha256: string
}

interface MissingIdentity {
  readonly file: string
  readonly role: string
  readonly sourceType: number
  readonly sourceSubtype: number
}

interface SourceObjectType {
  readonly type: number
  readonly subtype: number
}

interface LedgerRecord {
  readonly file: string
  readonly sourceId: string
  readonly sourceSha256: string
  readonly enabledBySource: boolean
  readonly sourceTarget: SourceObjectType
  readonly effectiveTarget: SourceObjectType
  readonly sharedParametersFrom: string
  readonly functionMultiplicity: number
  readonly identitiesComplete: boolean
}

interface ReplacementCompilation {
  readonly policy: {
    readonly schemaVersion: 1
    readonly contract: typeof SOURCE_REPLACEMENT_CONTRACT
    readonly enabled: boolean
    readonly sourceArchiveSha256: typeof SOURCE_REPLACEMENT_ARCHIVE
    readonly plans: readonly ReplacementPlan[]
  }
  readonly review: {
    readonly sourceProgramSha256: string
    readonly sourceRecords: readonly SourceRecord[]
    readonly selectedPrivate: boolean
    readonly activation: boolean
    readonly missing: readonly MissingIdentity[]
    readonly ledger: readonly LedgerRecord[]
    readonly shared143: {
      readonly parameterOrder: readonly string[]
      readonly effectiveSource: string
      readonly functionHandlers: 2
      readonly dayOneHandlers: 2
      readonly sourceEvidence: string
      readonly binaryEvidence: {
        readonly sha256: string
        readonly loadDirectory: string
        readonly orderedList: string
        readonly linkEqualIdHandlers: string
        readonly evidenceId: string
      }
    }
  }
}

export const SOURCE_REPLACEMENT_CONTRACT: 'source-object-replacements-v1'
export const SOURCE_REPLACEMENT_ARCHIVE: '452c833214b4c6df2a5e430bf4dd526ccd71792ede166ac2d77646516322731c'

export function digest(value: unknown): string
export function sourceScriptOrder(names: readonly string[]): string[]
export function productionReplacementObjectResolver(
  projectRoot: string,
  options?: { readonly additional?: Readonly<Record<string, ObjectIdentity>> },
): ObjectResolver
export function compileSourceReplacementPolicy(
  options: SourceSelection,
): ReplacementCompilation
