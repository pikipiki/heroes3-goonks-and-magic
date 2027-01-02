import { z } from 'zod'

const CAMPAIGN_BLOCK = z.object({
  receiver: z.string(),
  selectors: z.array(z.object({ number: z.number().optional() })),
  commands: z.array(z.unknown()),
})
const REMOVAL_ARGUMENT = z.object({
  kind: z.string(),
  access: z.string(),
  number: z.number(),
})
const REMOVAL_OPERATION = z.object({
  code: z.string(),
  args: z.array(REMOVAL_ARGUMENT),
})
const REMOVAL_COMMAND = z.object({
  receiver: z.string(),
  conditions: z.array(z.unknown()),
  operations: z.array(REMOVAL_OPERATION),
})

export const REGISTRY_FIXTURES = {
  campaignBundle: z.object({
    sha256: z.string(),
    originalMessages: z.array(z.string()),
  }),
  campaignActivation: z.object({ keepDisabled: z.boolean() }),
  removalProgram: z.object({ blocks: z.array(CAMPAIGN_BLOCK) }),
  removalCommands: z.array(REMOVAL_COMMAND),
  removalObjects: z.record(z.string(), z.object({ type: z.string() })),
  removalRock: z.object({
    x: z.number(),
    y: z.number(),
    l: z.number(),
    template: z.object({ mask: z.array(z.string()) }),
  }),
  removalPosition: z.tuple([z.number(), z.number(), z.number()]),
}
