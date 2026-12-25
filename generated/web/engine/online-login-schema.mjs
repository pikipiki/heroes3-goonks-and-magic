import { boolean, exactOptional, object, string } from './schema.mjs'
export const onlineLoginSchema = object({
  onlineHasAccount: boolean(),
  onlinePending: exactOptional(boolean()),
  onlineStatus: exactOptional(string()),
})
