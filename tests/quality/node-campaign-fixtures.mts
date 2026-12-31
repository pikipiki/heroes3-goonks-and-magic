import { z } from 'zod'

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

export const CAMPAIGN_FIXTURES = {
  skillProgram: SKILL_PROGRAM,
  advancedCore: ADVANCED_CORE,
  skillProof: SKILL_PROOF,
  scalarProgram: SCALAR_PROGRAM,
  identityProgram: IDENTITY_PROGRAM,
  identityProof: IDENTITY_PROOF,
  localArrayProgram: LOCAL_ARRAY_PROGRAM,
  localArrayProof: LOCAL_ARRAY_PROOF,
}
