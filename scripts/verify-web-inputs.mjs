import filesystem from 'node:fs'
import { createHash } from 'node:crypto'
import { listModAssets } from './mod-assets.mjs'

const archive =
  'outputs/vcmi-wasm-goonk-0.4.318-wog-machine-balance-engine.tar.gz'
const preparer = filesystem.readFileSync('scripts/prepare-web.mjs', 'utf8')
if (!preparer.includes("const archive='" + archive + "',marker=")) {
  throw new Error(
    'Review the engine archive selected by scripts/prepare-web.mjs',
  )
}

const approvedSha =
  '9c737d8b464594854a30ce33e8591ba5135cd76eddebb68c04067504096866db'
if (!filesystem.lstatSync(archive).isFile())
  throw new Error('Invalid engine archive: ' + archive)
const fingerprint = createHash('sha256')
  .update(filesystem.readFileSync(archive))
  .digest('hex')
if (fingerprint !== approvedSha)
  throw new Error('Engine archive SHA-256 mismatch: ' + archive)

listModAssets('mod')
