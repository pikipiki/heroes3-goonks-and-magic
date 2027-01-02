import { z } from 'zod'

const FILE_REFERENCE = z.object({ file: z.string(), sha256: z.string() })
const FILES = z.array(FILE_REFERENCE)
const BINDING = z.object({ implementation: FILES, evidence: FILES })
const EVENT = z.object({
  id: z.string(),
  kind: z.string(),
  source: z.object({ file: z.string() }),
  bindings: z.array(BINDING),
})
const SCRIPT = z.object({
  file: z.string(),
  events: z.number(),
  triggers: z.number(),
})
const DEFINITION = z.object({ definition: FILE_REFERENCE })
const EXPERIENCE = z.object({ status: z.string(), evidence: FILES })
const ARTIFACT = z.object({
  active: z.boolean(),
  definition: FILE_REFERENCE.nullish(),
})
const CREATURE = z.object({ sourceId: z.number().nullable() })
const SUMMARY = z.object({
  sourceScripts: z.number(),
  triggerDeclarations: z.number(),
  postTriggerDeclarations: z.number(),
  creaturePropertyRules: z.number(),
  artifactPropertyRules: z.number(),
  dwellings: z.number(),
  banks: z.number(),
})
const INVENTORY = z.object({
  reference: z.object({ release: z.string() }),
  fullEraCompatibility: z.boolean(),
  summary: SUMMARY,
  events: z.array(EVENT),
  scripts: z.array(SCRIPT),
  nativeMechanisms: z.array(BINDING),
  experienceRules: z.array(EXPERIENCE),
  artifacts: z.array(ARTIFACT),
  creatureConfigs: z.array(CREATURE),
  creatureRules: z.array(z.unknown()),
  artifactRules: z.array(z.unknown()),
  dwellings: z.array(z.unknown()),
  banks: z.array(z.unknown()),
  objectDefinitions: z.array(DEFINITION),
  wogModules: z.array(DEFINITION),
})
const SOURCE_FILES = z.object({
  implementation: z.array(z.string()),
  evidence: z.array(z.string()),
})
const SOURCES = z.object({
  events: z.array(SOURCE_FILES),
  mechanisms: z.array(SOURCE_FILES),
  dwellingParser: z.string(),
})

export const COMPATIBILITY_FIXTURES = {
  eyeSourcePins: z.object({ sha256: z.tuple([z.string()]).rest(z.string()) }),
  compatibilityReport: INVENTORY,
  compatibilitySources: SOURCES,
}
export type InventoryReference = z.output<typeof FILE_REFERENCE>
