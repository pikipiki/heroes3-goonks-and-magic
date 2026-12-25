import { config } from './schema-runtime.mjs'

config({ jitless: true })

export {
  array,
  boolean,
  exactOptional,
  nullable,
  number,
  object,
  safeParse,
  string,
} from './schema-runtime.mjs'

export type { infer, ZodMiniType } from './schema-runtime.mjs'
