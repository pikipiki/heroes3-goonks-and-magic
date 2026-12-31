import filesystem from 'node:fs'
import { createHash } from 'node:crypto'
import {
  ENGINE_PREPARER_PATH,
  engineArchivePath,
} from './engine-archive-path.mts'
import { listModAssets } from './mod-assets.mjs'

const archive = 'outputs/vcmi-wasm-goonk-0.4.339-wide-battle.tar.gz'
if (engineArchivePath() !== archive) {
  throw new Error(
    'Review the engine archive selected by ' + ENGINE_PREPARER_PATH,
  )
}

const approvedSha =
  'dbe5c037b4c369c7c250a82ad41f81b9b3ee8eb2ee06725167a6eb39dec0e918'
if (!filesystem.lstatSync(archive).isFile())
  throw new Error('Invalid engine archive: ' + archive)
const fingerprint = createHash('sha256')
  .update(filesystem.readFileSync(archive))
  .digest('hex')
if (fingerprint !== approvedSha)
  throw new Error('Engine archive SHA-256 mismatch: ' + archive)

listModAssets('mod')
