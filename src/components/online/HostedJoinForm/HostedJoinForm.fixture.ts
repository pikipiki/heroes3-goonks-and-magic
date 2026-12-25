import { object, string } from 'zod/mini'
import { createStateStore } from '../../../browser/engine/state-store.mjs'
import {
  hostedJoinCodeHintKey,
  readHostedJoinCode,
} from '../../../browser/hosted-join-code.mjs'
import type { HostedJoinCodeOptions } from '../../../browser/hosted-join-code.types.mjs'
import type {
  HostedJoinFormServices,
  HostedJoinFormState,
} from '../../../browser/hosted-join-form.types.mjs'
import type { HostedJoinSchema } from '../../../browser/hosted-join-schema.types.mjs'
import type { Language } from '../../../browser/locale-state.mjs'

function ignoreAction(): void {}

export function createHostedJoinFixture(
  language: Language,
  initial: HostedJoinFormState,
  connect: HostedJoinFormServices['connect'],
): HostedJoinFormServices {
  const state = createStateStore(initial)

  function chooseKind(kind: HostedJoinFormState['kind']): void {
    const { pending } = state.read()

    state.publish({ kind, pending })
  }

  const code = string().check((payload): void => {
    const { kind } = state.read()
    const options: HostedJoinCodeOptions = { kind, poolAvailable: true }
    const value = payload.value

    if (readHostedJoinCode(value, options) !== null) {
      return
    }

    const message = hostedJoinCodeHintKey(value, options.kind)
    payload.issues.push({ code: 'custom', input: value, message })
  })
  const schema: HostedJoinSchema = object({ code })

  return {
    language,
    state,
    schema,
    connect,
    chooseKind,
    changeCode: ignoreAction,
    formRef: ignoreAction,
  }
}
