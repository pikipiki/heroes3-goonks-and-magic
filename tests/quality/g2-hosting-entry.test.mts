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
import type { SpawnSyncReturns } from 'node:child_process'

const script = fileURLToPath(
  new URL('../../work/browser-tests/fetch-hosting-entry.sh', import.meta.url),
)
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
      *:generated/web/hosting-bootstrap.mjs) [ "$FAKE_GENERATED" = 1 ] ;;
      *:web/hosting-bootstrap.mjs) [ "$FAKE_GENERATED" = 0 ] ;;
    esac ;;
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
})

it('refuses different candidate and published bootstrap bytes', () => {
  const { status } = fetchEntry({ FAKE_GENERATED: '1', FAKE_OTHER_BOOT: '1' })

  expect(status).not.toBe(0)
})
