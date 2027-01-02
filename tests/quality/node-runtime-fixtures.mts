import { z } from 'zod'
import { SOUND_MODULE } from './node-archive-fixtures.mts'

const BUILD = z.looseObject({ exitCode: z.number() })
const FRAGMENT = z.object({ text: z.string(), sha256: z.string() })
const CATALOGUE = z.looseObject({
  nativeBuild: BUILD,
  sourceBindings: z.record(z.string(), z.string()),
  engineSha256: z.string(),
  oldReaderControl: z.object({
    scenarios: z
      .tuple([
        z.object({
          readerVersion: z.number(),
          futureVersion: z.number(),
          rejectedBeforeScriptExecution: z.boolean(),
        }),
      ])
      .rest(z.unknown()),
  }),
})
const ENGINE_RUN = z.looseObject({
  passed: z.boolean(),
  errors: z.array(z.unknown()),
  engineSha256: z.string(),
})
const SCREEN = z.looseObject({
  viewport: z.object({ width: z.number() }),
  input: z.string(),
})
const QUICK_CASE = SCREEN.extend({
  programSha256: z.string(),
  empty: z.string(),
  returned: z.array(z.number()),
  root: z.array(z.number()),
  nativeSaveVersion: z.number(),
})
const QUICK_RUN = ENGINE_RUN.extend({
  programFileSha256: z.string(),
  scenarios: z.tuple([QUICK_CASE]).rest(QUICK_CASE),
})
const QUICK_HISTORY = z.looseObject({
  historicalSharedBehavior: z.boolean(),
  root: z.array(z.number()),
})
const QUICK_PROOF = CATALOGUE.extend({
  upstreamReference: z.object({ fragments: z.array(FRAGMENT) }),
  codec: BUILD.extend({ fullExistingCodecExitCode: z.number() }),
  reports: z
    .object({ touchPortrait: QUICK_RUN, desktopMouse: QUICK_RUN })
    .catchall(QUICK_RUN),
  serialization: z.object({
    newSaveVersion: z.number(),
    previousSaveVersion: z.number(),
    catalogueCountUnchanged: z.number(),
  }),
  historicalControl: z.object({
    engineSha256: z.string(),
    scenarios: z.tuple([QUICK_HISTORY]).rest(QUICK_HISTORY),
  }),
  legacyPendingSave: z.object({
    scenarios: z.tuple([QUICK_HISTORY]).rest(QUICK_HISTORY),
  }),
})
const RECEIVER_ARGUMENT = z.looseObject({ number: z.number().optional() })
const RECEIVER_OPERATION = z.object({ args: z.array(RECEIVER_ARGUMENT) })
const RECEIVER_COMMAND = z.object({
  operations: z.tuple([RECEIVER_OPERATION]).rest(RECEIVER_OPERATION),
})
const RECEIVER_BLOCK = z.object({
  selectors: z.array(RECEIVER_ARGUMENT),
  commands: z.tuple([RECEIVER_COMMAND]).rest(RECEIVER_COMMAND),
})
const RECEIVER_PROGRAM = z.object({
  schemaVersion: z.number(),
  stringLocals: z.string(),
  blocks: z.array(RECEIVER_BLOCK),
})
const CHOICE = z.object({ label: z.string() })
const DIALOGUE = z.looseObject({
  seen: z.array(z.string()),
  choices: z.tuple([CHOICE, CHOICE]).rest(CHOICE),
  nativeSaveVersion: z.number(),
})
const RECEIVER_CASE = SCREEN.extend({
  ...DIALOGUE.shape,
  programSha256: z.string(),
})
const RECEIVER_RUN = ENGINE_RUN.extend({
  scenarios: z.tuple([RECEIVER_CASE]).rest(RECEIVER_CASE),
})
const RECEIVER_PROOF = CATALOGUE.extend({
  upstreamReference: z.object({ fragments: z.array(FRAGMENT) }),
  linuxSanitizers: BUILD.extend({ regressions: z.array(BUILD) }),
  sourceAudit: z.object({
    trackedFilesChecked: z.number(),
    mismatches: z.array(z.unknown()),
  }),
  serialization: z.object({
    previousSaveVersion: z.number(),
    newSaveVersion: z.number(),
    choiceCount: z.number(),
    legacyScopeInputVersion: z.number(),
    legacyScopeOutputVersion: z.number(),
  }),
  reports: z
    .object({ touchPortrait: RECEIVER_RUN, desktopMouse: RECEIVER_RUN })
    .catchall(RECEIVER_RUN),
  oldPublishedControl: z.object({
    scenarios: z.tuple([DIALOGUE]).rest(DIALOGUE),
  }),
  nativeRegressions: z.record(z.string(), ENGINE_RUN),
  archive: z.object({ runtimeByteIdenticalToTestedCandidate: z.boolean() }),
})

const REGISTER = z.object({ number: z.number() })
const LOCAL = z.object({ index: REGISTER })
const LOCAL_WRITE = z.object({ selectors: z.tuple([LOCAL]).rest(z.unknown()) })
const TEXT_VALUE = z.object({ text: z.string() })
const MESSAGE = z.object({
  operations: z
    .tuple([z.object({ args: z.tuple([TEXT_VALUE]).rest(z.unknown()) })])
    .rest(z.unknown()),
})
const BANK_COMMANDS = z
  .tuple([LOCAL_WRITE, LOCAL_WRITE, MESSAGE])
  .rest(z.unknown())
type BankCommands = z.output<typeof BANK_COMMANDS> & {
  slice(
    start: 0,
    end: 2,
  ): [z.output<typeof LOCAL_WRITE>, z.output<typeof LOCAL_WRITE>]
}
const PREFIX = z.object({
  operations: z
    .tuple([
      z.object({ args: z.tuple([REGISTER]).rest(z.unknown()) }),
      z.object({ code: z.string() }),
      z.object({ args: z.array(REGISTER) }),
    ])
    .rest(z.unknown()),
})
const INDIRECT = z.object({
  space: z.string(),
  index: z.object({ space: z.string() }),
})
const INDEX_WRITE = z.object({
  selectors: z.tuple([INDIRECT]).rest(z.unknown()),
})
const INDEX_COMMANDS = z.tuple([PREFIX, INDEX_WRITE]).rest(z.unknown())
type IndexCommands = z.output<typeof INDEX_COMMANDS> & {
  at(index: -1): z.output<typeof MESSAGE>
}

function hasIndexCommands(value: unknown): value is IndexCommands {
  const parsed = INDEX_COMMANDS.safeParse(value)

  return parsed.success && MESSAGE.safeParse(parsed.data.at(-1)).success
}

const STRING_BANK = z.object({
  schemaVersion: z.number(),
  stringLocals: z.string(),
  blocks: z
    .tuple([
      z.object({
        commands: z.custom<BankCommands>(
          (value) => BANK_COMMANDS.safeParse(value).success,
        ),
      }),
    ])
    .rest(z.unknown()),
})
const STRING_INDEX = z.object({
  blocks: z
    .tuple([z.object({ commands: z.custom<IndexCommands>(hasIndexCommands) })])
    .rest(z.unknown()),
})
const STRING_CASE = SCREEN.extend({
  programSha256: z.string(),
  seen: z.array(z.string()),
})
const STRING_RUN = ENGINE_RUN.extend({
  scenarios: z.tuple([STRING_CASE]).rest(STRING_CASE),
})
const LEGACY_CASE = z.object({
  historicalSharedBehavior: z.boolean(),
  nativeSaveVersion: z.number(),
})
const STRING_PROOF = CATALOGUE.extend({
  upstreamReference: RECEIVER_PROOF.shape.upstreamReference,
  linuxSanitizers: RECEIVER_PROOF.shape.linuxSanitizers,
  sourceAudit: RECEIVER_PROOF.shape.sourceAudit,
  serialization: z.object({
    previousSaveVersion: z.number(),
    newSaveVersion: z.number(),
    choiceCount: z.number(),
    headers: z.record(z.string(), z.object({ version: z.number() })),
  }),
  legacyAst: z.object({
    rows: z.number(),
    unrepairedPrograms: z.number(),
    differences: z.array(z.unknown()),
  }),
  reports: z
    .object({ touchPortrait: STRING_RUN, desktopMouse: STRING_RUN })
    .catchall(STRING_RUN),
  nativeRegressions: RECEIVER_PROOF.shape.nativeRegressions,
  legacyPendingSave: z.object({
    passed: z.boolean(),
    scenarios: z.tuple([LEGACY_CASE]).rest(z.unknown()),
  }),
  archive: RECEIVER_PROOF.shape.archive.extend({
    runtimeFiles: z.array(z.object({ identical: z.boolean() })),
  }),
})

const RANGE_VALUES = z.array(z.number())
const RANGE_CASE = SCREEN.extend({
  programSha256: z.string(),
  nativeSaveVersion: z.number(),
  fixed: z.string(),
  before: RANGE_VALUES,
  after: RANGE_VALUES,
  bounds: z.array(z.tuple([z.number(), z.number()])),
})
const RANGE_RUN = ENGINE_RUN.extend({
  scenarios: z.tuple([RANGE_CASE]).rest(RANGE_CASE),
})
const RANGE_PROOF = CATALOGUE.extend({
  upstreamReference: z.object({
    sources: z.array(RECEIVER_PROOF.shape.upstreamReference),
  }),
  linuxSanitizers: RECEIVER_PROOF.shape.linuxSanitizers,
  sourceAudit: RECEIVER_PROOF.shape.sourceAudit,
  serialization: STRING_PROOF.shape.serialization.omit({ headers: true }),
  reports: z
    .object({ touchPortrait: RANGE_RUN, desktopMouse: RANGE_RUN })
    .catchall(RANGE_RUN),
  legacyAst: z.object({
    differences: z.array(z.unknown()),
    mergedDifferences: z.array(z.unknown()),
    caveByteIdentical: z.boolean(),
  }),
  nativeRegressions: RECEIVER_PROOF.shape.nativeRegressions,
})

const RECORDER = z.function({ input: z.array(z.unknown()), output: z.void() })

export const RUNTIME_FIXTURES = {
  soundModule: SOUND_MODULE,
  henchmenConfiguration: z.object({
    henchmen: z.object({
      settings: z.record(z.string(), z.union([z.number(), z.boolean()])),
    }),
  }),
  battlePresses: z.strictObject({
    send: RECORDER,
    notify: RECORDER,
    clearSelection: RECORDER,
    confirmSelection: RECORDER,
    chooseTacticsPoint: RECORDER,
    placeTacticsUnit: RECORDER,
    choosePoint: RECORDER,
    cancelSpell: RECORDER,
    takeStance: RECORDER,
    requestAutoCombat: RECORDER,
    closeSheet: RECORDER,
    showInspection: RECORDER,
  }),
  mapPresses: z.strictObject({
    send: RECORDER,
    notify: RECORDER,
    openSheet: RECORDER,
    closeSheet: RECORDER,
    forgetMove: RECORDER,
    resetView: RECORDER,
    showHeroArmy: RECORDER,
  }),
  rangeProof: RANGE_PROOF,
  stringBankProgram: STRING_BANK,
  stringIndexProgram: STRING_INDEX,
  stringLocalProof: STRING_PROOF,
  quickScopeProof: QUICK_PROOF,
  receiverProgram: RECEIVER_PROGRAM,
  receiverProof: RECEIVER_PROOF,
  nodeArguments: z.tuple([z.string()]).rest(z.string()),
  packageLoader: z.function({
    input: [z.string(), z.number()],
    output: z.unknown(),
  }),
  garbageCollector: z.function({ input: [], output: z.unknown() }),
}
