import { useState } from 'react'

export function useOpeningCount(open: boolean): number {
  const [seen, setSeen] = useState({ open, count: 0 })

  if (seen.open !== open) {
    setSeen({ open, count: seen.count + Number(open) })
  }

  return seen.count
}
