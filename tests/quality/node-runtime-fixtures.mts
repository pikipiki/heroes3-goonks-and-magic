import { z } from 'zod'

export const RUNTIME_FIXTURES = {
  nodeArguments: z.tuple([z.string()]).rest(z.string()),
  packageLoader: z.function({
    input: [z.string(), z.number()],
    output: z.unknown(),
  }),
  garbageCollector: z.function({ input: [], output: z.unknown() }),
}
