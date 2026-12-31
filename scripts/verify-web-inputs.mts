import filesystem from 'node:fs'
import { createHash } from 'node:crypto'
import {
  ENGINE_PREPARER_PATH,
  engineArchivePath,
} from './engine-archive-path.mts'
import { listModAssets } from './mod-assets.mjs'

const archive = 'outputs/vcmi-wasm-goonk-0.4.340-opfs-signed.tar.gz'
if (engineArchivePath() !== archive) {
  throw new Error(
    'Review the engine archive selected by ' + ENGINE_PREPARER_PATH,
  )
}

const approvedSha =
  'd0d89fa6564e8523a73b7109b5caee1402820d9ba4915e0c0f5edc2036b10d31'
if (!filesystem.lstatSync(archive).isFile())
  throw new Error('Invalid engine archive: ' + archive)
const fingerprint = createHash('sha256')
  .update(filesystem.readFileSync(archive))
  .digest('hex')
if (fingerprint !== approvedSha)
  throw new Error('Engine archive SHA-256 mismatch: ' + archive)

listModAssets('mod')
