import { useState } from 'react'

export function useLastShown<Value>(
  next: Value | null,
  isSame: (first: Value, second: Value) => boolean,
  held: boolean,
): Value | null {
  const [shown, setShown] = useState(next)

  if (next === null || (held && shown !== null)) {
    return shown
  }

  if (shown === null || !isSame(shown, next)) {
    setShown(next)
  }

  return next
}
