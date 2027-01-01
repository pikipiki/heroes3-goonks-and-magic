import { z } from 'zod'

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

export const RUNTIME_FIXTURES = {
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
