import { ROOT } from './asset-cache.mjs'
import { storageSummary } from './game-storage.mjs'
async function readSizes(listFiles) {
  try {
    const { gameBytes, saveBytes, saveFiles } = storageSummary(
      await listFiles(ROOT),
    )
    return { phase: 'measured', gameBytes, saveBytes, saveFiles }
  } catch {
    return { phase: 'failed' }
  }
}
export function createStorageMeasure(listFiles, onMeasured) {
  let latest = 0
  return async function measure() {
    const attempt = latest + 1
    latest = attempt
    onMeasured({ phase: 'measuring' })
    const sizes = await readSizes(listFiles)
    if (attempt === latest) {
      onMeasured(sizes)
    }
  }
}
