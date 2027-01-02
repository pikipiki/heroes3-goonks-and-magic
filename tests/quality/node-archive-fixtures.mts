import { z } from 'zod'

const SOUND_ARCHIVE = z.object({
  names: z.array(z.string()),
  extract: z.function({ input: [z.string()], output: z.instanceof(Buffer) }),
})
const BANK_SOUND = z.object({
  bytes: z.instanceof(Buffer),
  archive: z.string(),
  sha256: z.string(),
})
const BANK_RESOLVER = z.function({ input: [z.string()], output: BANK_SOUND })
export const SOUND_MODULE = z.object({
  readEraSoundArchive: z.function({
    input: [z.instanceof(Buffer)],
    output: SOUND_ARCHIVE,
  }),
  createEraBankSoundResolver: z.function({
    input: [z.string()],
    output: BANK_RESOLVER,
  }),
})
