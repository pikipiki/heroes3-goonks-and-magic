import type { UserEvent } from '@testing-library/user-event'

export function reactPlayer(): UserEvent
export function inReact<Details extends readonly unknown[], Result>(
  signal: (...details: Details) => Result,
  ...details: Details
): Result
