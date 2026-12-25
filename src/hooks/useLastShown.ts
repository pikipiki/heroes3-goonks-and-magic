import { useState } from 'react'

export function useLastShown<Value>(
  next: Value | null,
  isSame: (first: Value, second: Value) => boolean,
  held: boolean,
): Value | null {
  const [shown, setShown] = useState(next)

  const keepsShown = held && shown !== null

  if (next === null || keepsShown) {
    return shown
  }

  if (shown === null || !isSame(shown, next)) {
    setShown(next)
  }

  return next
}
