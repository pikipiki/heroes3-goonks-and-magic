import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, expect, it } from 'vitest'
import {
  hostingImports,
  publishedDigests,
} from '../../work/browser-tests/hosting-entry-sources.mts'
import { hostingResource } from '../../work/browser-tests/hosting-entry-route.mts'
import type { SpawnSyncReturns } from 'node:child_process'

const script = fileURLToPath(
  new URL('../../work/browser-tests/fetch-hosting-entry.sh', import.meta.url),
)
const IMPORTS = [
  'hosted-game-location.mjs',
  'hosting-retry-state.mjs',
  'hosting-startup-gate.mjs',
]
const publication = { databaseId: 42, headSha: 'a'.repeat(40) }

const digest: (text: string) => string = (text) =>
  createHash('sha256').update(text).digest('hex')

let folder: string

const commands = {
  gh: `if [ "$1 $2" = "run list" ]; then printf '%s' "$FAKE_PUBLICATIONS"; exit; fi
while [ "$1" != --dir ]; do shift; done
printf '%s  index.html\\n' "$FAKE_INDEX_DIGEST" > "$2/goonk-pages-sha256.txt"`,
  git: `case "$1" in
  cat-file)
    case "$3" in
      *:generated/web/*.mjs) [ "$FAKE_GENERATED" = 1 ] ;;
      *:web/hosting-bootstrap.mjs) [ "$FAKE_GENERATED" = 0 ] ;;
    esac ;;
  diff)
    if [ "\${6:-}" = "generated/web/$FAKE_CHANGED" ]; then exit 1; fi ;;
  show)
    if [ "$2" = "HEAD:generated/web/hosting-bootstrap.mjs" ] && [ "$FAKE_OTHER_BOOT" = 1 ]; then
      printf 'different bootstrap'
    else
      printf '%s' "\${2##*/}"
    fi ;;
  ls-tree) printf 'web/a.css\\nweb/b.mjs\\n' ;;
esac`,
  curl: `while [ "$1" != --output ]; do shift; done
name="\${2##*/}"
if [ "$name" = "$FAKE_ALTERED" ]; then name=altered; fi
printf '%s' "$name" > "$2"`,
}

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'goonk-hosting-'))
  await mkdir(join(folder, 'bin'))
  await mkdir(join(folder, 'proof'))

  for (const [name, body] of Object.entries(commands)) {
    const path = join(folder, 'bin', name)

    await writeFile(path, `#!/usr/bin/env bash\nset -eu\n${body}\n`)
    await chmod(path, 0o755)
  }
})
afterEach(() => rm(folder, { recursive: true }))

const fetchEntry: (
  environment?: Record<string, string>,
) => SpawnSyncReturns<string> = (environment = {}) =>
  spawnSync('bash', [script, join(folder, 'entry'), join(folder, 'proof')], {
    encoding: 'utf8',
    env: {
      ...process.env,
      PATH: `${join(folder, 'bin')}${delimiter}${process.env.PATH}`,
      GITHUB_REPOSITORY: 'owner/repository',
      FAKE_PUBLICATIONS: JSON.stringify([publication]),
      FAKE_INDEX_DIGEST: digest('index.html'),
      FAKE_ALTERED: '',
      FAKE_CHANGED: '',
      FAKE_GENERATED: '0',
      FAKE_OTHER_BOOT: '0',
      ...environment,
    },
  })

it('records the online publication and the digest of each published source', async () => {
  const { status, stderr } = fetchEntry()

  expect(stderr).toBe('')
  expect(status).toBe(0)

  const recorded = await readFile(
    join(folder, 'proof/publication.json'),
    'utf8',
  )

  expect(JSON.parse(recorded)).toEqual(publication)

  const sources = await readFile(
    join(folder, 'entry/published-sources.txt'),
    'utf8',
  )

  expect(sources.trim().split('\n')).toEqual([
    `${digest('hosting-bootstrap.mjs')}  hosting-bootstrap.mjs`,
    `${digest('dosvcmi.png')}  dosvcmi.png`,
    `${digest('a.css')}  web/a.css`,
  ])
})

it.each([
  ['no publication', { FAKE_PUBLICATIONS: '[]' }],
  ['another entry page', { FAKE_ALTERED: 'index.html' }],
  ['another logo', { FAKE_ALTERED: 'dosvcmi.png' }],
  ['another start script', { FAKE_ALTERED: 'hosting-bootstrap.mjs' }],
])('refuses %s', (_case, environment: Record<string, string>) => {
  const { status, stdout } = fetchEntry(environment)

  expect(status).not.toBe(0)

  if (environment.FAKE_ALTERED)
    expect(stdout).toContain(`${environment.FAKE_ALTERED}: FAILED`)
})

it('follows the same logical entry in the generated directory', async () => {
  const { status, stderr } = fetchEntry({ FAKE_GENERATED: '1' })

  expect(stderr).toBe('')
  expect(status).toBe(0)

  const bootSource = await readFile(
    join(folder, 'proof/published-bootstrap.mjs'),
    'utf8',
  )

  expect(bootSource).toBe('hosting-bootstrap.mjs')

  const entry = join(folder, 'entry')
  const sources = await publishedDigests(entry)
  const modules = await hostingImports(entry, sources)

  expect([...modules.keys()]).toEqual(IMPORTS.map((name) => '/' + name))

  for (const name of IMPORTS) {
    expect(modules.get('/' + name)).toEqual(Buffer.from(name))
  }
})

it('refuses different candidate and published bootstrap bytes', () => {
  const { status } = fetchEntry({ FAKE_GENERATED: '1', FAKE_OTHER_BOOT: '1' })

  expect(status).not.toBe(0)
})

it.each(IMPORTS)('rejects altered published bytes for %s', (name) => {
  const result = fetchEntry({ FAKE_GENERATED: '1', FAKE_ALTERED: name })

  expect(result.status).not.toBe(0)
  expect(result.stdout).toContain(name + ': FAILED')
})

it.each(IMPORTS)('rejects a divergent candidate for %s', (name) => {
  const result = fetchEntry({ FAKE_GENERATED: '1', FAKE_CHANGED: name })

  expect(result.status).not.toBe(0)
})

it('rejects an incomplete set and changes after verification', async () => {
  const result = fetchEntry({ FAKE_GENERATED: '1' })
  const entry = join(folder, 'entry')
  const sources = await publishedDigests(entry)
  const name = 'hosted-game-location.mjs'

  expect(result.status).toBe(0)

  await writeFile(join(entry, name), 'changed')

  await expect(hostingImports(entry, sources)).rejects.toThrow(
    'Changed published module',
  )

  sources.delete(name)

  await expect(hostingImports(entry, sources)).rejects.toThrow(
    'Missing published module',
  )
})

it('keeps the previous single-file entry isolated', async () => {
  const result = fetchEntry()
  const entry = join(folder, 'entry')
  const sources = await publishedDigests(entry)
  const modules = await hostingImports(entry, sources)

  expect(result.status).toBe(0)
  expect(modules.size).toBe(0)
})

it.each([
  'invalid',
  digest('file') + '  file  second',
  [digest('file') + '  file', digest('file') + '  file'].join('\n'),
])('rejects malformed or duplicate published sources %s', async (line) => {
  await writeFile(join(folder, 'published-sources.txt'), line)

  await expect(publishedDigests(folder)).rejects.toThrow()
})

const PAGES = new URL('https://example.org/game/')
const PORT = 8765
const LOCAL_SERVER = 'http://127.0.0.1:8765/'

it.each([
  ...IMPORTS,
  'index.html?mobile=1#small-screen',
  'game.html?mobile=1',
  'web/ui/material-components.css?v=abcd',
])('serves the verified bytes under the published URL for %s', (name) => {
  const request = new URL(name, PAGES)
  const original = request.href
  const local = hostingResource(request, PAGES, PORT)

  expect(local?.href).toBe(LOCAL_SERVER + name.split('#')[0])
  expect(request.href).toBe(original)
})

it.each([
  'https://other.example/game/index.html',
  'http://example.org/game/index.html',
  'https://example.org/game-old/index.html',
  '../outside',
  '/game/../outside',
])('excludes requests outside the published project at %s', (path) => {
  expect(hostingResource(new URL(path, PAGES), PAGES, PORT)).toBeUndefined()
})
