import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import {
  copyFile,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

interface ImageRecord {
  readonly path: string
  readonly url: string
  readonly sha256: string
  readonly size: number
}

interface MediaManifest {
  readonly schemaVersion: number
  readonly contract: string
  readonly images: readonly ImageRecord[]
}

interface CaseInput {
  readonly manifest: MediaManifest
  readonly rejectMovies?: boolean
  readonly verifyPublished?: boolean
}

type CaseAction = (namespace: unknown, address: string) => Promise<unknown>

const FIRST_BYTES = Buffer.from([0, 7, 255])
const SECOND_BYTES = Buffer.from([12, 31, 0, 70])
const MOVIE_BYTES = Buffer.from('synthetic animation payload')
const MOVIE_PATH = 'data/zvs/cmp.res/derived/placeholder.png'
const MOVIE_URL = `campaign-media/${checksum(MOVIE_BYTES)}.png`

function checksum(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex')
}

function image(path: string, bytes: Uint8Array): ImageRecord {
  const sha256 = checksum(bytes)
  const size = bytes.length
  const url = `campaign-media/${sha256}.bmp`

  return { path, sha256, size, url }
}

const FIRST = image('data/fixture.bmp', FIRST_BYTES)
const SECOND = image('data/zvs/cmp.res/another_fixture.bmp', SECOND_BYTES)
const OTHER_SHA = checksum(Buffer.from('different size or content'))
const BASE_MANIFEST: MediaManifest = {
  schemaVersion: 1,
  contract: 'source-campaign-media-v1',
  images: [FIRST, SECOND],
}

async function writeTreeFile(
  base: string,
  name: string,
  content: Uint8Array | string,
): Promise<void> {
  const filename = join(base, name)

  await mkdir(dirname(filename), { recursive: true })
  await writeFile(filename, content)
}

async function snapshot(folder: string): Promise<[string, number[]][]> {
  if (!existsSync(folder)) {
    return []
  }

  const entries = await readdir(folder, {
    recursive: true,
    withFileTypes: true,
  })
  const paths = entries
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .sort()
  const snapshots: [string, number[]][] = []

  for (const filename of paths) {
    const bytes = await readFile(filename)

    snapshots.push([relative(folder, filename), Array.from(bytes)])
  }

  return snapshots
}

async function stage(
  scratch: string,
  address: string,
  input: CaseInput,
): Promise<void> {
  const src = fileURLToPath(address)
  const media = join(scratch, 'fake-input')
  const manifestFile = join(media, 'manifest.json')
  const movieCalls = join(scratch, 'movie-check.txt')
  const dependencies = join(scratch, 'scripts', 'era-bridge', 'campaigns')

  await mkdir(dependencies, { recursive: true })
  await copyFile(src, join(scratch, 'scripts', 'publish-campaign-media.mjs'))
  await writeTreeFile(
    dependencies,
    'importer.mjs',
    [
      "import { createHash } from 'node:crypto'",
      "export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')",
    ].join('\n'),
  )
  await writeTreeFile(
    dependencies,
    'import-media.mjs',
    [
      `export const mediaRoot = ${JSON.stringify(media)}`,
      `export const mediaManifest = ${JSON.stringify(manifestFile)}`,
    ].join('\n'),
  )

  const movie = { browser: { path: MOVIE_PATH, url: MOVIE_URL } }
  const movieResult = input.rejectMovies
    ? "throw new Error('fixture movie check failed')"
    : `return { movies: [${JSON.stringify(movie)}] }`

  await writeTreeFile(
    dependencies,
    'convert-movies.mjs',
    [
      "import { appendFileSync } from 'node:fs'",
      'export function checkCampaignMovies() {',
      `appendFileSync(${JSON.stringify(movieCalls)}, 'checked\\n')`,
      movieResult,
      '}',
    ].join('\n'),
  )
  await writeTreeFile(media, 'manifest.json', JSON.stringify(input.manifest))
  await writeTreeFile(media, FIRST.path, FIRST_BYTES)
  await writeTreeFile(media, SECOND.path, SECOND_BYTES)
  await writeTreeFile(media, MOVIE_PATH, MOVIE_BYTES)
}

function publishMedia(namespace: unknown, target: string): unknown {
  if (typeof namespace !== 'object' || namespace === null) {
    throw new Error('The publication fixture could not load its entry')
  }

  if (
    !('publishCampaignMedia' in namespace) ||
    typeof namespace.publishCampaignMedia !== 'function'
  ) {
    throw new Error('The publication fixture did not find its export')
  }

  return Reflect.apply(namespace.publishCampaignMedia, undefined, [target])
}

async function run(address: string, input: CaseInput): Promise<unknown> {
  const scratch = await mkdtemp(join(tmpdir(), 'goonk-campaign-media-'))
  const dist = join(scratch, 'dist')

  try {
    await stage(scratch, address, input)
    await writeTreeFile(dist, `web/${FIRST.url}`, 'replace these bytes')
    const entry = join(scratch, 'scripts', 'publish-campaign-media.mjs')
    const namespace: unknown = await import(pathToFileURL(entry).href)
    let failure: string | undefined
    let returned: unknown
    try {
      returned = publishMedia(namespace, dist)
    } catch (error: unknown) {
      failure = error instanceof Error ? error.message : String(error)
    }

    const movieCalls = join(scratch, 'movie-check.txt')
    const movieTrace = existsSync(movieCalls)
      ? await readFile(movieCalls, 'utf8')
      : ''
    const files = await snapshot(dist)

    if (input.verifyPublished) {
      assert.equal(failure, undefined)
      assert.equal(movieTrace, 'checked\n')
      const expected = new Map([
        [`web/${FIRST.url}`, Array.from(FIRST_BYTES)],
        [`web/${SECOND.url}`, Array.from(SECOND_BYTES)],
        [`web/${MOVIE_URL}`, Array.from(MOVIE_BYTES)],
      ])

      assert.deepEqual(new Map(files), expected)
    }

    return { failure, returned, movieTrace, files }
  } finally {
    await rm(scratch, { recursive: true, force: true })
  }
}

function scenario(input: CaseInput): CaseAction {
  function compare(_namespace: unknown, address: string): Promise<unknown> {
    return run(address, input)
  }

  return compare
}

export const loadModule = false

export default function campaignMediaCases(): Iterable<
  readonly [string, CaseAction]
> {
  return [
    [
      'publishes both forms of image path and verified movie bytes',
      scenario({ manifest: BASE_MANIFEST, verifyPublished: true }),
    ],
    [
      'refuses a different manifest version',
      scenario({ manifest: { ...BASE_MANIFEST, schemaVersion: 2 } }),
    ],
    [
      'refuses a different manifest contract',
      scenario({ manifest: { ...BASE_MANIFEST, contract: 'fixture' } }),
    ],
    [
      'refuses an image path with the wrong extension',
      scenario({
        manifest: {
          ...BASE_MANIFEST,
          images: [{ ...FIRST, path: 'data/fixture.png' }],
        },
      }),
    ],
    [
      'refuses an image URL that does not match the digest',
      scenario({
        manifest: {
          ...BASE_MANIFEST,
          images: [{ ...FIRST, url: 'campaign-media/other.bmp' }],
        },
      }),
    ],
    [
      'refuses the wrong byte count without publishing the movie',
      scenario({
        manifest: {
          ...BASE_MANIFEST,
          images: [{ ...FIRST, size: FIRST.size + 1 }],
        },
      }),
    ],
    [
      'refuses the right byte count with a different digest',
      scenario({
        manifest: {
          ...BASE_MANIFEST,
          images: [
            {
              ...FIRST,
              sha256: OTHER_SHA,
              url: `campaign-media/${OTHER_SHA}.bmp`,
            },
          ],
        },
      }),
    ],
    [
      'a failed movie check preserves images already written',
      scenario({ manifest: BASE_MANIFEST, rejectMovies: true }),
    ],
  ]
}
