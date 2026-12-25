import { ROOT } from './asset-cache.mjs'
import { storageSummary } from './game-storage.mjs'
import type { StoredEntries } from './storage-platform.mjs'

export type StorageMeasure =
  | { readonly phase: 'failed' | 'measuring' }
  | {
      readonly phase: 'measured'
      readonly gameBytes: number
      readonly saveBytes: number
      readonly saveFiles: number
    }

export type ListFiles = (root: string) => Promise<StoredEntries>

async function readSizes(listFiles: ListFiles): Promise<StorageMeasure> {
  try {
    const { gameBytes, saveBytes, saveFiles } = storageSummary(
      await listFiles(ROOT),
    )

    return { phase: 'measured', gameBytes, saveBytes, saveFiles }
  } catch {
    return { phase: 'failed' }
  }
}

export function createStorageMeasure(
  listFiles: ListFiles,
  onMeasured: (measure: StorageMeasure) => void,
): () => Promise<void> {
  let latest = 0

  return async function measure(): Promise<void> {
    const attempt = latest + 1

    latest = attempt
    onMeasured({ phase: 'measuring' })

    const sizes = await readSizes(listFiles)

    if (attempt === latest) {
      onMeasured(sizes)
    }
  }
}
