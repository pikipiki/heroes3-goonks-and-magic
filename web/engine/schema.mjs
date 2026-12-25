import { config } from './schema-runtime.mjs'
config({ jitless: true })
export {
  array,
  boolean,
  exactOptional,
  nullable,
  number,
  object,
  record,
  safeParse,
  string,
} from './schema-runtime.mjs'
