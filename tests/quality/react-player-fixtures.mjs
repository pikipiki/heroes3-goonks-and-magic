import { act } from 'react'
import { configure, userEvent } from 'storybook/test'
import './cloneable-event-fixtures.mjs'

async function withActEnvironment(enabled, callback) {
  const previous = globalThis.IS_REACT_ACT_ENVIRONMENT
  globalThis.IS_REACT_ACT_ENVIRONMENT = enabled
  try {
    return await callback()
  } finally {
    globalThis.IS_REACT_ACT_ENVIRONMENT = previous
  }
}

function flushSynchronously(callback) {
  const previous = globalThis.IS_REACT_ACT_ENVIRONMENT
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  let result
  act(() => {
    result = callback()
  })
  globalThis.IS_REACT_ACT_ENVIRONMENT = previous
  return result
}

configure({
  eventWrapper: flushSynchronously,
  asyncWrapper: async (callback) => {
    const result = await withActEnvironment(false, callback)
    await withActEnvironment(true, () => act(async () => Promise.resolve()))
    return result
  },
})

export const reactPlayer = () => userEvent.setup()

export const inReact = (signal, ...details) =>
  flushSynchronously(() => signal(...details))
