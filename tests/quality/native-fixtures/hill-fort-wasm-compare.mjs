import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { compareStorybookPixels } from '../storybook-pixels.mjs'

const [expected, actual, output, referenceFile] = process.argv.slice(2)
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const reference = JSON.parse(readFileSync(referenceFile, 'utf8'))
const candidate = {
  run: Number(process.env.GITHUB_RUN_ID),
  sha: readFileSync(join(actual, 'candidate-sha.txt'), 'utf8').trim(),
  engine: JSON.parse(readFileSync(join(actual, 'engine-build.json'), 'utf8')),
}
assert.equal(candidate.sha, process.env.GITHUB_SHA)
assert.deepEqual(candidate.engine, JSON.parse(readFileSync(join(expected,'engine-build.json'),'utf8')))
const seedHash = readFileSync(join(output,'seed.sha256'),'utf8').trim()
assert.match(seedHash, /^[a-f0-9]{64}$/)
assert.match(reference.headSha, /^[a-f0-9]{40}$/)
assert.ok(Number.isSafeInteger(reference.databaseId))
const samples = []
for (const [browser, language] of [['chromium', 'fr'], ['webkit', 'en']]) {
  const images = [390, 568, 844].map((width) => `hill-fort-${language}-${width}.png`).sort()
  for (const root of [expected, actual]) {
    const found = readdirSync(join(root, browser)).filter((file) => file.endsWith('.png')).sort()
    assert.deepEqual(found, images)
  }
  for (const name of images) {
    const prior = readFileSync(join(expected, browser, name))
    const current = readFileSync(join(actual, browser, name))
    const { changedPixels, toleratedPixels, diff } = compareStorybookPixels(prior, current)
    const result = { browser, language, image: name, changedPixels, toleratedPixels, referenceSHA256: hash(prior), candidateSHA256: hash(current) }
    if (changedPixels) {
      const differences = join(output, 'diff', browser)
      mkdirSync(differences, { recursive: true })
      writeFileSync(join(differences, name), PNG.sync.write(diff))
    }
    samples.push(result)
  }
}
const report = { reference, candidate, seedSha256: seedHash, samples, g2Closed: false }
writeFileSync(join(output, 'comparison.json'), JSON.stringify(report, null, 2) + '\n')
const differences = samples.filter(({ changedPixels }) => changedPixels)
console.log(`${samples.length} native Hill Fort comparisons, ${differences.length} differences.`)
assert.deepEqual(differences, [])
