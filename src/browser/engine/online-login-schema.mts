import { boolean, exactOptional, object, string } from './schema.mjs'
import type { infer as Infer } from './schema.mjs'

export const onlineLoginSchema = object({
  onlineHasAccount: boolean(),
  onlinePending: exactOptional(boolean()),
  onlineStatus: exactOptional(string()),
})

export type OnlineLoginData = Infer<typeof onlineLoginSchema>
