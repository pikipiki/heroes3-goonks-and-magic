import { act } from 'react'
import { configure, userEvent } from 'storybook/test'
import './cloneable-event-fixtures.mjs'

declare const globalThis: { IS_REACT_ACT_ENVIRONMENT?: boolean | undefined }

async function withActEnvironment<Value>(
  enabled: boolean,
  callback: () => Value,
): Promise<Awaited<Value>> {
  const previous = globalThis.IS_REACT_ACT_ENVIRONMENT
  globalThis.IS_REACT_ACT_ENVIRONMENT = enabled
  try {
    return await callback()
  } finally {
    globalThis.IS_REACT_ACT_ENVIRONMENT = previous
  }
}

function flushSynchronously<Value>(callback: () => Value): Value | undefined {
  const previous = globalThis.IS_REACT_ACT_ENVIRONMENT
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  let result: Value | undefined
  act(() => {
    result = callback()
  })
  globalThis.IS_REACT_ACT_ENVIRONMENT = previous
  return result
}

configure({
  eventWrapper: flushSynchronously,
  asyncWrapper: async (callback: () => unknown) => {
    const result = await withActEnvironment(false, callback)
    await withActEnvironment(true, () => act(async () => Promise.resolve()))
    return result
  },
})

export const reactPlayer = (): ReturnType<typeof userEvent.setup> =>
  userEvent.setup()

export const inReact = <Details extends unknown[], Result>(
  signal: (...args: Details) => Result,
  ...details: Details
): Result | undefined => flushSynchronously(() => signal(...details))
