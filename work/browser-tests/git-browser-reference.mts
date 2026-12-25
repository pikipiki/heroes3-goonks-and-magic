import { execFileSync } from 'node:child_process'

function readGitBlob(revision: string, logicalName: string): Buffer {
  return execFileSync('git', ['show', revision + ':' + logicalName], {
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}

export function readBrowserModuleFromRevision(
  revision: string,
  logicalName: string,
): Buffer {
  try {
    return readGitBlob(revision, logicalName)
  } catch (error) {
    const canBeGenerated =
      logicalName.startsWith('web/') && logicalName.endsWith('.mjs')

    if (!canBeGenerated) {
      throw error
    }
  }

  return readGitBlob(revision, 'generated/' + logicalName)
}
