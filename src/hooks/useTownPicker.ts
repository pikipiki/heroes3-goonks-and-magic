import { useState } from 'react'
import type { PictureLibrary } from '../browser/picture-library.types.mjs'
import type {
  TownPickerControl,
  TownPickerRequest,
} from './useTownPicker.types'

export function useTownPicker(library: PictureLibrary): TownPickerControl {
  const [request, setRequest] = useState<TownPickerRequest | null>(null)

  async function open(
    setting: string,
    pictures: readonly string[],
  ): Promise<void> {
    const attempt = { setting, ready: false }

    setRequest(attempt)
    await library.load(pictures)
    setRequest((current) =>
      current === attempt ? { ...attempt, ready: true } : current,
    )
  }

  function close(): void {
    setRequest(null)
  }

  return { request, open, close }
}
