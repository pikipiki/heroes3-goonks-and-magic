import filesystem from 'node:fs'
import { createHash } from 'node:crypto'
import { listModAssets } from './mod-assets.mjs'

const archive = 'outputs/vcmi-wasm-goonk-0.4.313-rank-stats-engine.tar.gz'
const preparer = filesystem.readFileSync('scripts/prepare-web.mjs', 'utf8')
if (!preparer.includes("const archive='" + archive + "',marker=")) {
  throw new Error(
    'Review the engine archive selected by scripts/prepare-web.mjs',
  )
}

const approvedSha =
  '02926b141f7c16fc34f980b59ea0119db63549b763baf6282b804894bc7c6826'
if (!filesystem.lstatSync(archive).isFile())
  throw new Error('Invalid engine archive: ' + archive)
const fingerprint = createHash('sha256')
  .update(filesystem.readFileSync(archive))
  .digest('hex')
if (fingerprint !== approvedSha)
  throw new Error('Engine archive SHA-256 mismatch: ' + archive)

listModAssets('mod')
