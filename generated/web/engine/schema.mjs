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
  tuple,
  unknown,
} from './schema-runtime.mjs'
