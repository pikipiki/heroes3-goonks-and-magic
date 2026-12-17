import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import filesystem from 'node:fs'

const source = 'work/vcmi-wasm/emscripten'
const archive =
  process.argv[2] ||
  'outputs/vcmi-wasm-goonk-0.4.317-wog-war-machine-upgrades-engine.tar.gz'
const required = [
  'vcmiclient.js',
  'vcmiclient.wasm',
  'vcmiclient.data',
  'vcmiclient.data.js',
]
for (const name of required)
  if (!filesystem.existsSync(`${source}/html5/${name}`))
    throw new Error(`Missing engine output: html5/${name}`)
execFileSync(
  'tar',
  [
    '--uid',
    '0',
    '--gid',
    '0',
    '--uname',
    'root',
    '--gname',
    'root',
    '--no-xattrs',
    '--no-mac-metadata',
    '-czf',
    archive,
    '-C',
    source,
    'html5',
  ],
  { env: { ...process.env, COPYFILE_DISABLE: '1' }, stdio: 'inherit' },
)
const digest = createHash('sha256')
  .update(filesystem.readFileSync(archive))
  .digest('hex')
console.log(`${archive} ${digest}`)
