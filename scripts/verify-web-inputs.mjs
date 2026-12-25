import filesystem from 'node:fs'
import { createHash } from 'node:crypto'
import { listModAssets } from './mod-assets.mjs'

const archive =
  'outputs/vcmi-wasm-goonk-0.4.337-inquisitor-exchange-engine.tar.gz'
const preparer = filesystem.readFileSync('scripts/prepare-web.mjs', 'utf8')
if (!preparer.includes("const archive='" + archive + "',marker=")) {
  throw new Error(
    'Review the engine archive selected by scripts/prepare-web.mjs',
  )
}

const approvedSha =
  '12fdfd3235a856bc14d8c24950c9a78ef5dc9615af3db99bab678371e9166c81'
if (!filesystem.lstatSync(archive).isFile())
  throw new Error('Invalid engine archive: ' + archive)
const fingerprint = createHash('sha256')
  .update(filesystem.readFileSync(archive))
  .digest('hex')
if (fingerprint !== approvedSha)
  throw new Error('Engine archive SHA-256 mismatch: ' + archive)

listModAssets('mod')
