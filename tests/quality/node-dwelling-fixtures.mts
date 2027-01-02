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

export const DWELLING_FIXTURES = {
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
