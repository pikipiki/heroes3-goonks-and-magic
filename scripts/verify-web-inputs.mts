import filesystem from 'node:fs'
import { createHash } from 'node:crypto'
import {
  ENGINE_PREPARER_PATH,
  engineArchivePath,
} from './engine-archive-path.mts'
import { listModAssets } from './mod-assets.mjs'

const archive = 'outputs/vcmi-wasm-goonk-0.4.338-map-relief.tar.gz'
if (engineArchivePath() !== archive) {
  throw new Error(
    'Review the engine archive selected by ' + ENGINE_PREPARER_PATH,
  )
}

const approvedSha =
  '07ff5a1d0aaf998514394c34ce72c8614316e550b3e64b3688867bcb3698127c'
if (!filesystem.lstatSync(archive).isFile())
  throw new Error('Invalid engine archive: ' + archive)
const fingerprint = createHash('sha256')
  .update(filesystem.readFileSync(archive))
  .digest('hex')
if (fingerprint !== approvedSha)
  throw new Error('Engine archive SHA-256 mismatch: ' + archive)

listModAssets('mod')
