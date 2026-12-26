import { object, string } from './engine/schema.mjs'
import {
  hostedJoinCodeHintKey,
  readHostedJoinCode,
} from './hosted-join-code.mjs'
import type { HostedJoinCodeOptions } from './hosted-join-code.types.mjs'

const JOIN_FIELDS = { code: string() }

export function createHostedJoinSchema(
  readOptions: () => HostedJoinCodeOptions,
): ReturnType<typeof object<typeof JOIN_FIELDS>> {
  const code = JOIN_FIELDS.code.check((payload): void => {
    const options = readOptions()
    const value = payload.value

    if (readHostedJoinCode(value, options) !== null) {
      return
    }

    const message = hostedJoinCodeHintKey(value, options.kind)
    payload.issues.push({ code: 'custom', input: value, message })
  })

  return object({ code })
}
