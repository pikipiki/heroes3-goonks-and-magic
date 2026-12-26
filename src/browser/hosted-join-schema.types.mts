import type { infer as Infer } from './engine/schema.mjs'
import type { createHostedJoinSchema } from './hosted-join-schema.mjs'

export type HostedJoinSchema = ReturnType<typeof createHostedJoinSchema>
export type HostedJoinFormValues = Infer<HostedJoinSchema>
