import filesystem from 'node:fs'
import { createHash } from 'node:crypto'
import {
  ENGINE_PREPARER_PATH,
  engineArchivePath,
} from './engine-archive-path.mts'
import { listModAssets } from './mod-assets.mjs'

const archive = 'outputs/vcmi-wasm-goonk-0.4.337-storage-bridges.tar.gz'
if (engineArchivePath() !== archive) {
  throw new Error(
    'Review the engine archive selected by ' + ENGINE_PREPARER_PATH,
  )
}

const approvedSha =
  'c5f379a60b8d5753f349373ed93f6267ffd4552c13b53f2601bdf29a380e6918'
if (!filesystem.lstatSync(archive).isFile())
  throw new Error('Invalid engine archive: ' + archive)
const fingerprint = createHash('sha256')
  .update(filesystem.readFileSync(archive))
  .digest('hex')
if (fingerprint !== approvedSha)
  throw new Error('Engine archive SHA-256 mismatch: ' + archive)

listModAssets('mod')
