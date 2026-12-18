import filesystem from 'node:fs'
import { createHash } from 'node:crypto'
import { listModAssets } from './mod-assets.mjs'

const archive = 'outputs/vcmi-wasm-goonk-0.4.318-wog-loan-bank-engine.tar.gz'
const preparer = filesystem.readFileSync('scripts/prepare-web.mjs', 'utf8')
if (!preparer.includes("const archive='" + archive + "',marker=")) {
  throw new Error(
    'Review the engine archive selected by scripts/prepare-web.mjs',
  )
}

const approvedSha =
  '2e4432e32f0c33dc1c5b65399f0d1c01d522cca4a67c1e3a7437869d1289ca57'
if (!filesystem.lstatSync(archive).isFile())
  throw new Error('Invalid engine archive: ' + archive)
const fingerprint = createHash('sha256')
  .update(filesystem.readFileSync(archive))
  .digest('hex')
if (fingerprint !== approvedSha)
  throw new Error('Engine archive SHA-256 mismatch: ' + archive)

listModAssets('mod')
