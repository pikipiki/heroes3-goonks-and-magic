import { readFileSync } from 'node:fs'

export const ENGINE_PREPARER_PATH = 'scripts/prepare-web.mts'
const ARCHIVE_DECLARATION =
  /^const archive\s*=\s*['"](outputs\/[a-zA-Z0-9._-]+\.tar\.gz)['"]/gmu

export function engineArchivePath(): string {
  const script = readFileSync(ENGINE_PREPARER_PATH, 'utf8')
  const [first, duplicate] = Array.from(script.matchAll(ARCHIVE_DECLARATION))
  const archive = first?.[1]
  if (!archive || duplicate) {
    throw new Error(
      'Review the engine archive selected by ' + ENGINE_PREPARER_PATH,
    )
  }

  return archive
}
