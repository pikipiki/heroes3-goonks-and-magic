import test from 'node:test'
import assert from 'node:assert/strict'
import {
  analyzeComments,
  compareBaseline,
  growth,
  inScope,
} from '../scripts/check-comments.mjs'

test('Parser distinguishes actual comments from URLs, regex and embedded source strings', () => {
  const source =
    'const url = "https://example.test/a//b";\nconst code = `/* embedded C++ */`;\nconst pattern = /a\\/\\/b/;\n// description\nconst value = 1; // mixed\n/* two\n lines */\n'
  const { metrics } = analyzeComments(source, 'sample.mjs')

  assert.deepEqual(metrics, {
    comments: 3,
    commentLines: 4,
    fullCommentOnlyLines: 3,
    mixedLines: 1,
    protectedCandidateLines: 0,
    narrativeCandidateLines: 3,
  })
})

test('Type directives and legal notices remain separately visible in the estimate', () => {
  const source =
    '/** @license MIT */\n/** @type {number} */\nconst value = 1;\n// explanation\n'
  const { metrics, comments } = analyzeComments(source, 'sample.js')

  assert.equal(metrics.protectedCandidateLines, 2)
  assert.equal(metrics.narrativeCandidateLines, 1)

  if (comments[0] === undefined) {
    throw new Error('Expected fixture value')
  }

  assert.equal(comments[0].protection, 'legal-or-license')

  if (comments[1] === undefined) {
    throw new Error('Expected fixture value')
  }

  assert.equal(comments[1].protection, 'tooling-or-types-review')
})

test('JSX containers and mixed block comments do not count as removable whole lines', () => {
  const { metrics } = analyzeComments(
    'const view = <div>{/* explanation */}</div>;\n/* start */ const n = 1; /* end */\n',
    'sample.jsx',
  )

  assert.equal(metrics.comments, 3)
  assert.equal(metrics.fullCommentOnlyLines, 0)
  assert.equal(metrics.mixedLines, 2)
  assert.equal(
    analyzeComments('// types\nconst n: number = 1;', 'sample.mts').metrics
      .comments,
    1,
  )
})

test('The ratchet tracks identity and multiplicity, not only total comment counts', () => {
  const old = analyzeComments('// old\nconst n=1;', 'file.mjs').counts
  const moved = analyzeComments('\n\n// old\nconst n=1;', 'file.mjs').counts

  assert.deepEqual(
    compareBaseline({ 'file.mjs': moved }, { 'file.mjs': old }),
    { added: [], stale: [] },
  )

  const replacement = analyzeComments(
    '// different\nconst n=1;',
    'file.mjs',
  ).counts

  assert.equal(
    growth({ 'file.mjs': replacement }, { 'file.mjs': old }).length,
    1,
  )

  const duplicate = analyzeComments(
    '// old\n// old\nconst n=1;',
    'file.mjs',
  ).counts

  const extraComment = growth({ 'file.mjs': duplicate }, { 'file.mjs': old })[0]

  if (extraComment === undefined) {
    throw new Error('Expected the duplicate comment')
  }

  assert.equal(extraComment.extra, 1)
  assert.equal(compareBaseline({}, { 'file.mjs': old }).stale.length, 1)
  assert.equal(growth({ 'renamed.mjs': old }, { 'file.mjs': old }).length, 1)
})

test('Inventory excludes native Qt XML, generated outputs and third-party engine scripts', () => {
  assert(inScope('web/mobile.mjs'))
  assert(inScope('src/ui/game/services.jsx'))
  assert(inScope('server.mjs'))
  assert(inScope('test/relay.test.mjs'))
  assert(!inScope('work/vcmi-wasm/launcher/translation/french.ts'))
  assert(!inScope('work/vcmi-wasm/lib/html5/libopfs.js'))
  assert(!inScope('outputs/proof.mjs'))
  assert.throws(() => analyzeComments('const = ;', 'broken.mjs'))
})

test('CLI requires an exact shrink and rejects increasing a committed baseline', async () => {
  const fs = await import('node:fs')
  const os = await import('node:os')
  const path = await import('node:path')
  const { execFileSync } = await import('node:child_process')
  const { main, inventory, baselinePath } =
    await import('../scripts/check-comments.mjs')
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'goonk-comment-ratchet-'))

  const git = (...args: string[]) =>
    execFileSync(
      'git',
      [
        '-c',
        'user.name=Comment Test',
        '-c',
        'user.email=test@example.invalid',
        '-c',
        'commit.gpgsign=false',
        ...args,
      ],
      { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    )

  try {
    git('init', '-q')
    fs.writeFileSync(
      path.join(root, 'source.mjs'),
      '// retained\nexport const value = 1;\n',
    )
    git('add', 'source.mjs')
    git('commit', '-qm', 'Initial fixture')
    main(['init', '--root', root])
    git('add', baselinePath)
    git('commit', '-qm', 'Record baseline')

    const base = git('rev-parse', 'HEAD').trim()

    main(['check', '--root', root, '--base', base])
    fs.writeFileSync(path.join(root, 'source.mjs'), 'export const value = 1;\n')
    assert.throws(() => main(['check', '--root', root]), /Removed comments/)
    main(['shrink', '--root', root])
    main(['check', '--root', root, '--base', base])
    fs.writeFileSync(
      path.join(root, 'source.mjs'),
      '// replacement\nexport const value = 1;\n',
    )
    assert.throws(
      () => main(['shrink', '--root', root]),
      /New or changed comments/,
    )
    fs.writeFileSync(
      path.join(root, baselinePath),
      JSON.stringify(inventory(root)),
    )
    assert.throws(
      () => main(['check', '--root', root, '--base', base]),
      /may only shrink/,
    )
    assert.throws(
      () => main(['check', '--root', root, '--base', 'missing']),
      /full Git SHA/,
    )
    assert.throws(() => main(['init', '--root', root]), /already exists/)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})
