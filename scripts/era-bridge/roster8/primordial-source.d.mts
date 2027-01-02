import type { ExperienceRow } from '../creatures/crexpbon.mjs'

export const SOURCE_PRIMORDIAL_CONTRACT: 'source-primordial-dragons-v1'

interface PrimordialReview {
  readonly sourceId: number
  readonly contract: typeof SOURCE_PRIMORDIAL_CONTRACT
}

interface PrimordialInputs extends PrimordialReview {
  readonly cfg: string
  readonly rows: readonly ExperienceRow[]
  readonly installedRows: readonly ExperienceRow[]
  readonly fearBonus: { readonly type: string; readonly stacking: string }
  readonly resolveCreature: (creatureId: number) => string | null
}

interface PrimordialExperience {
  readonly bonus: { readonly type: string; readonly subtype?: string }
  readonly values: readonly number[]
}

interface PrimordialCompilation {
  readonly activation: boolean
  readonly nativeValidated: boolean
  readonly definition: {
    readonly special: boolean
    readonly abilities: {
      readonly sourceInitialCasts: { readonly val: number }
    }
    readonly stackExperience: readonly PrimordialExperience[]
  }
  readonly defaults: {
    readonly replacedByOwn: readonly unknown[]
    readonly rows: readonly unknown[]
  }
  readonly sourceRuntimeRows: readonly {
    readonly spell: number
    readonly mastery: number
    readonly rankChances: readonly number[]
  }[]
}

export function reviewedPrimordialFields(
  text: string,
  review: PrimordialReview,
): Readonly<Record<string, number>> & { readonly Level: number }

export function reviewedPrimordialExperience(
  rows: readonly ExperienceRow[],
  review: PrimordialReview,
): readonly ExperienceRow[]

export function compilePrimordial(
  inputs: PrimordialInputs,
): PrimordialCompilation
