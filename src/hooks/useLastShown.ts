import { useState } from 'react'

export function useLastShown<Value>(
  next: Value | null,
  isSame: (first: Value, second: Value) => boolean,
): Value | null {
  const [shown, setShown] = useState(next)

  if (next !== null && (shown === null || !isSame(shown, next))) {
    setShown(next)
  }

  return next ?? shown
}
