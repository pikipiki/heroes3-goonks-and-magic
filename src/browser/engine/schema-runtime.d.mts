import type { ZodMiniType } from 'zod/mini'

export type SchemaOf<Value> = ZodMiniType<Value>

export {
  array,
  boolean,
  config,
  exactOptional,
  nullable,
  number,
  object,
  record,
  safeParse,
  string,
  tuple,
  unknown,
  type infer,
} from 'zod/mini'
