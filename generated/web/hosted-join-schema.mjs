import { object, string } from './engine/schema.mjs'
import {
  hostedJoinCodeHintKey,
  readHostedJoinCode,
} from './hosted-join-code.mjs'
const JOIN_FIELDS = { code: string() }
export function createHostedJoinSchema(readOptions) {
  const code = JOIN_FIELDS.code.check((payload) => {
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
