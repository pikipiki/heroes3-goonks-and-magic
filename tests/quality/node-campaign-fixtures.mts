import { z } from 'zod'

import { REGISTRY_FIXTURES } from './node-campaign-registry-fixtures.mts'

const REGISTER = z.object({ number: z.number() })
const ARGUMENT = z.object({
  index: REGISTER.optional(),
  number: z.number().optional(),
  text: z.string().optional(),
})
const OPERATION = z.object({ args: z.tuple([ARGUMENT]).rest(ARGUMENT) })
const COMMAND = z.object({
  selectors: z.array(z.object({ index: REGISTER.optional() })),
  operations: z.tuple([OPERATION]).rest(OPERATION),
})
const BLOCK = z.object({ commands: z.tuple([COMMAND]).rest(COMMAND) })
const LOCAL_ARRAY_PROGRAM = z.object({
  schemaVersion: z.number(),
  blocks: z.tuple([BLOCK]).rest(BLOCK),
})
const SCENARIO = z.looseObject({
  viewport: z.object({ width: z.number() }),
  input: z.string(),
})
const REPORT = z.object({
  passed: z.boolean(),
  errors: z.array(z.unknown()),
  engineSha256: z.string(),
  programFileSha256: z.string(),
  scenarios: z.tuple([SCENARIO]).rest(SCENARIO),
})
const FRAGMENT = z.object({ text: z.string(), sha256: z.string() })
const LOCAL_ARRAY_PROOF = z.looseObject({
  upstreamReference: z.object({ fragments: z.array(FRAGMENT) }),
  sourceBindings: z.record(z.string(), z.string()),
  legacyAst: z.looseObject({}),
  webAssemblyVerification: z.looseObject({}),
  engineSha256: z.string(),
  reports: z
    .object({ touchPortrait: REPORT, desktopMouse: REPORT })
    .catchall(REPORT),
  previousEngineSave: z.object({ passed: z.boolean() }),
  freeingControl: z.object({ previousCompilerRejectsFree: z.boolean() }),
})
const REGISTER_SELECTOR = z.object({ space: z.string(), index: REGISTER })
const ASSIGNMENT = z.object({
  args: z
    .tuple([ARGUMENT.extend({ name: z.string().optional() })])
    .rest(z.unknown()),
})
const REGISTER_COMMAND = z.object({
  selectors: z.tuple([REGISTER_SELECTOR]).rest(z.unknown()),
  operations: z.tuple([ASSIGNMENT]).rest(z.unknown()),
})
const LOCAL_BLOCK = z.object({
  kind: z.string(),
  commands: z.tuple([REGISTER_COMMAND]).rest(z.unknown()),
})
const FIRST_SCOPE = LOCAL_BLOCK.extend({
  commands: z
    .tuple([REGISTER_COMMAND, REGISTER_COMMAND, REGISTER_COMMAND, COMMAND])
    .rest(z.unknown()),
})
const SCALAR_PROGRAM = z.object({
  blocks: z.tuple([FIRST_SCOPE, LOCAL_BLOCK]).rest(z.unknown()),
  initializers: z.array(z.unknown()),
  schemaVersion: z.number(),
})
const IDENTITY_PREFIX = z
  .tuple([REGISTER_COMMAND, REGISTER_COMMAND, REGISTER_COMMAND])
  .rest(z.unknown())
const CONDITIONAL = z.object({
  conditions: z
    .tuple([z.object({ any: z.array(z.unknown()) })])
    .rest(z.unknown()),
})
type IdentityCommands = z.output<typeof IDENTITY_PREFIX> & {
  at(index: -1): z.output<typeof CONDITIONAL>
}

function hasIdentityCommands(value: unknown): value is IdentityCommands {
  const prefix = IDENTITY_PREFIX.safeParse(value)
  if (!prefix.success) {
    return false
  }

  return CONDITIONAL.safeParse(prefix.data.at(-1)).success
}

const IDENTITY_BLOCK = z.object({
  commands: z.custom<IdentityCommands>(hasIdentityCommands),
})
const IDENTITY_PROGRAM = z.object({
  initializers: z.array(z.unknown()),
  blocks: z.tuple([IDENTITY_BLOCK]).rest(z.unknown()),
})
const CLASS_CASE = z.object({ mask: z.number(), grandmaster: z.number() })
const CLASS_SCENARIO = z.looseObject({ cases: z.array(CLASS_CASE) })
const CLASS_RUN = z.object({
  passed: z.boolean(),
  errors: z.array(z.unknown()),
  engineSha256: z.string(),
  scenarios: z.tuple([CLASS_SCENARIO]).rest(z.unknown()),
})
const IDENTITY_PROOF = z.looseObject({
  sourceBindings: z.record(z.string(), z.string()),
  engineSha256: z.string(),
  reports: z.record(z.string(), CLASS_RUN),
})

const SKILL_OPERATION = z.object({ code: z.string(), args: z.array(ARGUMENT) })
const SKILL_OPERATIONS = z.tuple([SKILL_OPERATION]).rest(SKILL_OPERATION)
type SkillOperations = {
  at(index: -1): z.output<typeof SKILL_OPERATION>
} & z.output<typeof SKILL_OPERATIONS>

function hasSkillOperations(value: unknown): value is SkillOperations {
  return SKILL_OPERATIONS.safeParse(value).success
}

const SKILL_COMMAND = z.object({
  receiver: z.string(),
  operations: z.custom<SkillOperations>(hasSkillOperations),
})
const FUNCTION_BLOCK = z.object({
  selectors: z.tuple([REGISTER]).rest(z.unknown()),
})
const SETTER_BLOCK = FUNCTION_BLOCK.extend({ commands: z.array(SKILL_COMMAND) })
const SKILL_PROGRAM = z.object({
  schemaVersion: z.number(),
  initializers: z.array(z.unknown()),
  blocks: z.tuple([FUNCTION_BLOCK, SETTER_BLOCK]).rest(FUNCTION_BLOCK),
})
const STEP = z.object({ visibleBlocks: z.number() })
const FLOW_STEP = STEP.extend({
  receiver: z.literal('__flow'),
  operations: z
    .tuple([z.object({ args: z.tuple([REGISTER]).rest(z.unknown()) })])
    .rest(z.unknown()),
})
const ACTION_STEP = STEP.extend({
  receiver: z.enum(['SN', 'VR', 'HE', 'IF', 'FU']),
})
const ADVANCED_CORE = z.object({
  contract: z.string(),
  components: z.array(z.unknown()),
  blocks: z.array(FUNCTION_BLOCK),
  initializers: z.array(z.union([FLOW_STEP, ACTION_STEP])),
})
const SKILL_CASES = z.looseObject({ cases: z.array(z.unknown()) })
const SKILL_REPORT = CLASS_RUN.extend({
  scenarios: z
    .tuple([
      z.object({ markers: z.array(z.unknown()) }),
      SKILL_CASES,
      SKILL_CASES,
    ])
    .rest(z.unknown()),
})
const SKILL_PROOF = IDENTITY_PROOF.extend({
  codec: z.object({ sourceAstVersion: z.number() }),
  oldReaderControl: z.object({ v3RejectedBeforeScriptExecution: z.boolean() }),
  reports: z.record(z.string(), SKILL_REPORT),
  previousEngineSave: z.object({ passed: z.boolean() }),
})

const FLOW_OPERATION = z.object({
  code: z.string(),
  args: z.tuple([REGISTER]).rest(z.unknown()),
})
const BRANCH = z.object({
  receiver: z.literal('__flow'),
  operations: z.tuple([FLOW_OPERATION]).rest(z.unknown()),
})
const NORMAL_COMMAND = z.object({
  receiver: z.enum(['IF', 'VR']),
  operations: z.tuple([SKILL_OPERATION]).rest(z.unknown()),
})
const STRUCTURED_COMMAND = z.union([BRANCH, NORMAL_COMMAND])
const STRUCTURED_COMMANDS = z
  .tuple([STRUCTURED_COMMAND])
  .rest(STRUCTURED_COMMAND)
type StructuredCommands = {
  at(index: -1): z.output<typeof STRUCTURED_COMMAND>
} & z.output<typeof STRUCTURED_COMMANDS>

function hasStructuredCommands(value: unknown): value is StructuredCommands {
  return STRUCTURED_COMMANDS.safeParse(value).success
}

const STRUCTURED_BLOCK = z.object({
  commands: z.custom<StructuredCommands>(hasStructuredCommands),
})
const STRUCTURED_PROGRAM = z.object({
  blocks: z.tuple([STRUCTURED_BLOCK]).rest(z.unknown()),
  schemaVersion: z.number(),
  contract: z.string(),
  sha256: z.string(),
})
const BOUND_COMMAND = z.object({
  source: z.unknown(),
  operations: z.tuple([OPERATION]).rest(z.unknown()),
})
const BOUND_BLOCK = FUNCTION_BLOCK.extend({
  commands: z.tuple([BOUND_COMMAND, BOUND_COMMAND]).rest(z.unknown()),
})
const BOUND_PROGRAM = z.object({
  sourceSha256: z.string(),
  sha256: z.string(),
  blocks: z
    .tuple([BOUND_BLOCK, FUNCTION_BLOCK.extend({ kind: z.string() })])
    .rest(z.unknown()),
})
const POINTS_ACTION = z.object({
  receiver: z.enum(['VR', 'HE', 'SN', '__flow']),
})
const POINTS_CALL = FUNCTION_BLOCK.extend({ receiver: z.literal('FU') })
const POINTS_BLOCK = z.object({
  commands: z.array(z.union([POINTS_ACTION, POINTS_CALL])),
})
const POINTS_PROGRAM = z.object({
  sourceSha256: z.string(),
  blocks: z.tuple([POINTS_BLOCK]).rest(z.unknown()),
})
const POINTS_PROOF = IDENTITY_PROOF.extend({
  legacyAst: z.object({
    checked: z.number(),
    byteIdenticalLegacyAst: z.boolean(),
  }),
  reports: z.record(z.string(), CLASS_RUN.omit({ scenarios: true })),
})

const BUILDING_OPERATION = z.object({
  code: z.string(),
  args: z.tuple([REGISTER, REGISTER, REGISTER]).rest(REGISTER),
})
const BUILDING_COMMAND = z.object({
  receiver: z.literal('CD'),
  operations: z.array(BUILDING_OPERATION),
})
const OTHER_INITIALIZER = z.object({
  receiver: z.enum(['IF', 'VR', 'UN', 'OW', 'OB', 'TM', 'HO']),
})
const DEMOLITION_PROGRAM = z.object({
  initializers: z.array(
    z.discriminatedUnion('receiver', [BUILDING_COMMAND, OTHER_INITIALIZER]),
  ),
})

const MEDIA_IMAGE = z.object({
  url: z.string(),
  size: z.number(),
  sha256: z.string(),
})

export const CAMPAIGN_FIXTURES = {
  ...REGISTRY_FIXTURES,
  campaignReview: z.object({ unsupportedSources: z.array(z.unknown()) }),
  campaignMedia: z.object({ images: z.array(MEDIA_IMAGE) }),
  demolitionProgram: DEMOLITION_PROGRAM,
  structuredProgram: STRUCTURED_PROGRAM,
  boundProgram: BOUND_PROGRAM,
  scriptTokens: z.tuple([z.unknown(), z.looseObject({})]).rest(z.unknown()),
  pointsProgram: POINTS_PROGRAM,
  pointsProof: POINTS_PROOF,
  mergedSteps: z.array(z.union([FLOW_STEP, ACTION_STEP])),
  skillProgram: SKILL_PROGRAM,
  advancedCore: ADVANCED_CORE,
  skillProof: SKILL_PROOF,
  scalarProgram: SCALAR_PROGRAM,
  identityProgram: IDENTITY_PROGRAM,
  identityProof: IDENTITY_PROOF,
  localArrayProgram: LOCAL_ARRAY_PROGRAM,
  localArrayProof: LOCAL_ARRAY_PROOF,
}
