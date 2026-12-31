import filesystem from 'node:fs'
import { createHash } from 'node:crypto'
import {
  ENGINE_PREPARER_PATH,
  engineArchivePath,
} from './engine-archive-path.mts'
import { listModAssets } from './mod-assets.mjs'

const archive = 'outputs/vcmi-wasm-goonk-0.4.341-signed-obstacles.tar.gz'
if (engineArchivePath() !== archive) {
  throw new Error(
    'Review the engine archive selected by ' + ENGINE_PREPARER_PATH,
  )
}

const approvedSha =
  '882edcf796fd48f7783a505fb2dd5d0ea740bce3df39e07635c5f095005ba0a1'
if (!filesystem.lstatSync(archive).isFile())
  throw new Error('Invalid engine archive: ' + archive)
const fingerprint = createHash('sha256')
  .update(filesystem.readFileSync(archive))
  .digest('hex')
if (fingerprint !== approvedSha)
  throw new Error('Engine archive SHA-256 mismatch: ' + archive)

listModAssets('mod')
