import filesystem from 'node:fs'
import { createHash } from 'node:crypto'
import { listModAssets } from './mod-assets.mjs'

const archive = 'outputs/vcmi-wasm-goonk-0.4.337-storage-bridges.tar.gz'
const preparer = filesystem.readFileSync('scripts/prepare-web.mjs', 'utf8')
if (!preparer.includes("const archive='" + archive + "',marker=")) {
  throw new Error(
    'Review the engine archive selected by scripts/prepare-web.mjs',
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
