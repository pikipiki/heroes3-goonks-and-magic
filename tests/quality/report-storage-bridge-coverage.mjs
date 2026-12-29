import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { convert } from 'ast-v8-to-istanbul'
import libCoverage from 'istanbul-lib-coverage'
import libReport from 'istanbul-lib-report'
import reports from 'istanbul-reports'
import { parseAstAsync } from 'vite'

const sourceRoot = fileURLToPath(
  new URL('../../work/vcmi-wasm/lib/html5/', import.meta.url),
)

function workerSource(ast, file) {
  const pending = [ast]
  while (pending.length > 0) {
    const node = pending.pop()
    if (!node || typeof node !== 'object') continue
    if (
      node.type === 'VariableDeclarator' &&
      node.id.name === 'opfsSyncWorkerSource'
    ) {
      if (node.init.type === 'Literal') {
        assert.equal(typeof node.init.value, 'string', file)
        return node.init.value
      }

      const { expressions, quasis, type } = node.init
      assert.equal(type, 'TemplateLiteral', file)
      assert.equal(expressions.length, 0, file)
      assert.equal(quasis.length, 1, file)
      assert.equal(typeof quasis[0].value.cooked, 'string', file)
      return quasis[0].value.cooked
    }
    pending.push(...Object.values(node))
  }
  throw new Error(`No storage worker template in ${file}`)
}

async function reportSource(coverageMap, file, source, ast, trace) {
  assert.equal(
    createHash('sha256').update(source).digest('hex'),
    trace?.sourceSha256,
    `Coverage source hash differs for ${file}`,
  )
  assert(
    trace.functions.some(({ ranges }) => ranges.some(({ count }) => count > 0)),
    `No execution recorded for ${file}`,
  )
  const coverage = {
    scriptId: trace.scriptId,
    url: pathToFileURL(file).href,
    functions: trace.functions,
  }
  coverageMap.merge(
    await convert({ ast, code: source, coverage, wrapperLength: 0 }),
  )
}

assert(process.argv[2], 'Pass the directory containing the three CDP traces')
const directory = resolve(process.argv[2])
const output = join(directory, 'report')
const coverageMap = libCoverage.createCoverageMap()
await mkdir(output, { recursive: true })

for (const name of ['dialogs', 'opfs-worker', 'libopfs']) {
  const file = join(sourceRoot, name + '.js')
  const source = await readFile(file, 'utf8')
  const ast = await parseAstAsync(source)
  const trace = JSON.parse(
    await readFile(join(directory, name + '.json'), 'utf8'),
  )
  await reportSource(coverageMap, file, source, ast, trace.wrapper ?? trace)
  if (name === 'libopfs')
    await reportSource(coverageMap, file, source, ast, trace.wasmfs)
  if (name !== 'dialogs') {
    const blob = workerSource(ast, file)
    const blobFile = join(output, name + '.blob.js')
    await reportSource(
      coverageMap,
      blobFile,
      blob,
      await parseAstAsync(blob),
      trace.worker,
    )
    await writeFile(blobFile, blob)
  }
}

assert.equal(coverageMap.files().length, 5)
const context = libReport.createContext({ dir: output, coverageMap })
for (const format of ['text', 'json', 'json-summary', 'lcovonly']) {
  reports.create(format).execute(context)
}

if (process.argv.includes('--check', 3)) {
  for (const file of coverageMap.files()) {
    const summary = coverageMap.fileCoverageFor(file).toSummary()
    for (const metric of ['statements', 'branches', 'functions', 'lines']) {
      assert.equal(
        summary[metric].covered,
        summary[metric].total,
        `${basename(file)} ${metric}`,
      )
    }
  }
}
