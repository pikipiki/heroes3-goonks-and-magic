import { z } from 'zod'

const FILES = z.map(z.string(), z.instanceof(Buffer))
const OPTIONS = z.record(z.string(), z.unknown())
const TEMPLATE = z.object({
  visitableFrom: z.array(z.string()),
  animation: z.string(),
})
const FIXTURE = z.object({ templates: z.object({ default: TEMPLATE }) })
const TYPES = z.object({
  portalOfSplendor: z.looseObject({
    creatures: z.array(z.array(z.string())),
    guards: z.array(z.unknown()),
  }),
})
const PATCH = z.object({
  definition: z.object({
    'core:creatureGeneratorCommon': z.object({ types: TYPES }),
  }),
  reusesNativeType: z.string(),
  fixtureDefinition: FIXTURE,
})
const COMPILED = z.object({
  config: z.string(),
  reusesNativeType: z.string(),
  fixtureDefinition: FIXTURE,
})
const REVIEW = z.object({
  files: FILES,
  diagnostics: z.array(z.unknown()),
  assets: z.array(z.unknown()),
  compiled: z.array(COMPILED),
  equivalence: z.array(
    z.object({
      byteIdentical: z.boolean(),
      blockedAndVisitableTilesIdentical: z.boolean(),
    }),
  ),
})
const IMPORTED = z.object({
  files: FILES,
  compiled: z.array(z.object({ id: z.string() })),
  diagnostics: z.array(
    z.looseObject({ id: z.string().optional(), code: z.string() }),
  ),
})

const SUMMON = z.object({
  levels: z.object({
    base: z.object({
      battleEffects: z.object({
        demonSummon: z.object({
          id: z.string(),
          eraDemonology: z.boolean().optional(),
        }),
      }),
    }),
  }),
})
const CLOSURE_ACTOR = z.object({
  sourceId: z.number(),
  obligations: z.array(z.object({ code: z.string() })),
  services: z.array(
    z.object({
      native: z.string().optional(),
      effective: z.object({ sourceLine: z.number().optional() }).optional(),
    }),
  ),
})
const HEALTH_ROW = z.object({
  bonus: z.object({
    stacking: z.string().optional(),
    val: z.number().optional(),
  }),
  values: z.array(z.unknown()),
})
const CLOSURE_DEFINITIONS = z.looseObject({
  eraCreature304: z.object({ upgrades: z.array(z.string()) }),
  eraCreature305: z.object({
    advMapAmount: z.object({ min: z.number(), max: z.number() }),
  }),
  eraCreature253: z.unknown().optional(),
})

export const DWELLING_FIXTURES = {
  dwellingClosure: z.object({
    activated: z.boolean(),
    activationReady: z.boolean(),
    candidateIds: z.array(z.number()),
    actors: z.array(CLOSURE_ACTOR),
    assets: z.array(z.object({ file: z.string(), bytes: z.number() })),
  }),
  dwellingActors: CLOSURE_DEFINITIONS,
  dwellingExperience: z.object({ stackExperience: z.array(HEALTH_ROW) }),
  dwellingSpells: z.object({
    sourceDwellingDemonology315: SUMMON,
    sourceDwellingDemonology60: SUMMON,
  }),
  dwellingFear: z.object({
    val: z.number(),
    valueType: z.string(),
    propagator: z.string(),
    propagationUpdater: z.string(),
    limiters: z.tuple([
      z.string(),
      z
        .tuple([z.string()])
        .rest(z.object({ type: z.string(), bonusType: z.string() })),
    ]),
  }),
  dwellingDuration: z.object({ val: z.number() }),
  dwellingRuntime: OPTIONS,
  dwellingModule: z.object({
    compileLegacyWogDwellingPatch: z.function({
      input: [OPTIONS],
      output: PATCH,
    }),
    prepareTumLegacyWogDwellings: z.function({
      input: [OPTIONS],
      output: REVIEW,
    }),
  }),
  dwellingResolvers: z.object({
    createProductionObjectResolvers: z.function({
      input: [OPTIONS],
      output: OPTIONS,
    }),
    readJsonc: z.function({ input: [z.string()], output: z.unknown() }),
  }),
  dwellingImporter: z.object({
    prepareTumObjectImport: z.function({ input: [OPTIONS], output: IMPORTED }),
  }),
  dwellingTypes: z.object({
    'core:creatureGeneratorCommon': z.object({ types: OPTIONS }),
  }),
  dwellingBase: z.object({
    creatureGeneratorCommon: z.object({ base: z.object({ base: OPTIONS }) }),
  }),
}

export type DwellingReview = z.output<typeof REVIEW>

export type ClosureActor = z.output<typeof CLOSURE_ACTOR>
export type ClosureFile =
  'dwellingClosure' | 'dwellingActors' | 'dwellingSpells'
