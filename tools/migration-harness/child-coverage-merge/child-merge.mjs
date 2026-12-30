import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { lstatSync, readFileSync, realpathSync, mkdirSync, existsSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseAstAsync } from 'vitest/node'
import convert from 'ast-v8-to-istanbul'
import libCoverage from 'istanbul-lib-coverage'
import libReport from 'istanbul-lib-report'
import reports from 'istanbul-reports'
import { ignoredConfigAlias } from './eslint-config-alias.mjs'
import { anonymousProof } from './anonymous-coverage.mjs'

const digest = value => createHash('sha256').update(value).digest('hex')
const decoder = new TextDecoder('utf-8', { fatal: true })
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const keysAre = (value, names) => isRecord(value) && Object.keys(value).length === names.length && names.every(k => Object.hasOwn(value, k))
const shaValid = value => typeof value === 'string' && /^[a-f0-9]{64}$/u.test(value)
const safeCount = value => Number.isSafeInteger(value) && value >= 0
const ensure = (condition, message) => { if (!condition) throw new Error(message) }
const parse = bytes => JSON.parse(decoder.decode(bytes))
// An output must originate from a fresh successful validated merge, unchanged.
const verifiedResults = new WeakMap()

function canonicalPath(path, type) {
  ensure(typeof path === 'string' && isAbsolute(path) && resolve(path) === path, 'path must be canonical absolute')
  ensure(realpathSync(path) === path, 'symlink or noncanonical path')
  const stat = lstatSync(path)
  ensure(type === 'file' ? stat.isFile() : stat.isDirectory(), `expected ${type}`)
  return path
}

function sourcePath(root, path) {
  ensure(typeof path === 'string' && path.length > 0 && !path.includes('\\') && !path.includes('\^@'), 'invalid source path')
  ensure(path.normalize('NFC') === path && !isAbsolute(path), 'invalid relative source path')
  const parts = path.split('/')
  ensure(parts.every(part => part.length > 0 && part !== '.' && part !== '..'), 'invalid source component')
  const full = join(root, ...parts)
  ensure(!relative(root, full).startsWith(`..${sep}`) && relative(root, full) !== '..', 'source escaped root')
  return canonicalPath(full, 'file')
}

function readBound(path, sha256) {
  canonicalPath(path, 'file')
  ensure(shaValid(sha256), 'missing/invalid SHA-256')
  const bytes = readFileSync(path)
  ensure(digest(bytes) === sha256, 'SHA-256 mismatch')
  return bytes
}

function verifyFile(data, file) {
  ensure(isRecord(data) && data.path === file, 'invalid report file path')
  for (const [counter, map] of [['s','statementMap'],['f','fnMap'],['b','branchMap']]) {
    ensure(isRecord(data[counter]) && isRecord(data[map]), 'invalid counter/map object')
    const mapKeys = Object.keys(data[map]).sort()
    ensure(mapKeys.every(key => /^(0|[1-9][0-9]*)$/u.test(key)), 'unexpected coverage map key')
    assert.deepEqual(Object.keys(data[counter]).sort(), mapKeys, 'counter/map keys mismatch')
    for (const [id, count] of Object.entries(data[counter])) {
      ensure(isRecord(data[map][id]), 'invalid map entry')
      if (counter === 'b') {
        ensure(Array.isArray(data[map][id].locations) && Array.isArray(count) && count.length === data[map][id].locations.length && count.length > 0, 'branch length mismatch')
        ensure(count.every(safeCount), 'invalid branch counter')
      } else ensure(safeCount(count), 'invalid hit counter')
    }
  }
}

const emptyMaps = data => ['statementMap','fnMap','branchMap'].every(name => Object.keys(data[name]).length === 0)

function assertMatch(unit, other, file) {
  verifyFile(unit, file)
  verifyFile(other, file)
  ensure(!emptyMaps(unit) && !emptyMaps(other), 'all-empty mapping is uninstrumented; refuse merge')
  for (const map of ['statementMap','fnMap','branchMap']) assert.deepEqual(other[map], unit[map], `incompatible ${map}`)
}

function validateScript(script, code) {
  ensure(typeof script.scriptId === 'string' && script.scriptId.length > 0, 'invalid script id')
  ensure(Array.isArray(script.functions) && script.functions.length > 0, 'missing script functions')
  for (const fn of script.functions) {
    ensure(typeof fn.functionName === 'string' && typeof fn.isBlockCoverage === 'boolean' && Array.isArray(fn.ranges) && fn.ranges.length > 0, 'invalid V8 function')
    for (const range of fn.ranges) {
      ensure(safeCount(range.count) && safeCount(range.startOffset) && safeCount(range.endOffset) && range.endOffset >= range.startOffset && (code === null || range.endOffset <= code.length), 'invalid V8 range')
    }
  }
  ensure(script.functions.some(fn => fn.ranges.some(range => range.count > 0)), 'no positive V8 execution evidence')
}

function childIdentity(path) {
  // NODE_V8_COVERAGE native filename: process, epoch, thread. Different workers
  // may legitimately share pid but not pid/thread. Reject ambiguity/replayed dumps.
  const parts = /^coverage-([1-9]\d*)-([1-9]\d*)-(0|[1-9]\d*)\.json$/u.exec(basename(path))
  ensure(parts !== null, 'unexpected Node V8 report filename')
  return `${parts[1]}:${parts[3]}`
}

function belongsTo(root, file) {
  const local = relative(root, file)
  return local !== '' && local !== '..' && !local.startsWith(`..${sep}`) && !isAbsolute(local)
}

// A trusted fixture builder binds original executed file URL to a retained
// exact-byte snapshot. Canonical and snapshot bytes are both verified. Only the
// URL is remapped, never V8 offsets/counters or source coordinates.
function loadCopyMap(root, reference, sources) {
  if (!Object.hasOwn(reference, 'copyMap')) return null
  const binding = reference.copyMap
  ensure(keysAre(binding, ['path','sha256']), 'invalid copy map reference')
  ensure(basename(binding.path) === 'source-map.json' && basename(dirname(reference.path)) === 'raw' && dirname(dirname(reference.path)) === dirname(binding.path), 'copy map/report belong to different invocations')
  const invocation = canonicalPath(dirname(binding.path), 'directory')
  const map = parse(readBound(binding.path, binding.sha256))
  ensure((keysAre(map, ['version','files']) || keysAre(map,['version','files','ignored'])) && map.version === 1 && Array.isArray(map.files) && map.files.length > 0, 'invalid copied source map')
  const copies = new Map()
  const seenCanonical = new Set()
  for (const entry of map.files) {
    ensure(keysAre(entry, ['projectPath','fixtureUrl','sha256','snapshotPath']), 'invalid copied source entry')
    const canonical = sourcePath(root, entry.projectPath)
    ensure(sources.has(canonical), 'copy map source outside allowlist')
    ensure(sources.get(canonical).sha256 === entry.sha256, 'copy map source SHA differs from bound canonical source')
    ensure(entry.snapshotPath === `sources/${entry.projectPath}`, 'unexpected snapshot path')
    const snapshot = sourcePath(invocation, entry.snapshotPath)
    readBound(snapshot, entry.sha256)
    readBound(canonical, entry.sha256)
    ensure(typeof entry.fixtureUrl === 'string' && entry.fixtureUrl.startsWith('file:'), 'invalid fixture URL')
    const fixture = fileURLToPath(entry.fixtureUrl)
    ensure(resolve(fixture) === fixture && pathToFileURL(fixture).href === entry.fixtureUrl && !belongsTo(root, fixture) && fixture !== root, 'invalid fixture file path')
    ensure(fixture.endsWith(`${sep}${entry.projectPath.split('/').join(sep)}`), 'fixture file does not match project path')
    ensure(!seenCanonical.has(canonical) && !copies.has(entry.fixtureUrl), 'duplicate copied source mapping')
    if (existsSync(fixture)) readBound(fixture, entry.sha256)
    seenCanonical.add(canonical)
    copies.set(entry.fixtureUrl, {file:canonical,snapshot,sha256:entry.sha256,fixture})
  }
  if (Object.hasOwn(map,'ignored')) {
    ensure(Array.isArray(map.ignored), 'invalid fixture ignore list')
    for (const entry of map.ignored) {
      ensure(keysAre(entry,['fixtureUrl','sha256','snapshotPath']) && typeof entry.snapshotPath === 'string' && entry.snapshotPath.startsWith('ignored/'), 'invalid fixture ignore entry')
      const snapshot=sourcePath(invocation, entry.snapshotPath)
      readBound(snapshot,entry.sha256)
      ensure(typeof entry.fixtureUrl === 'string' && entry.fixtureUrl.startsWith('file:'), 'invalid ignored fixture URL')
      const fixture=fileURLToPath(entry.fixtureUrl)
      ensure(resolve(fixture) === fixture && pathToFileURL(fixture).href === entry.fixtureUrl && !belongsTo(root,fixture) && fixture !== root && fixture.endsWith(`${sep}${entry.snapshotPath.slice(8).split('/').join(sep)}`), 'invalid ignored fixture file path')
      ensure(!copies.has(entry.fixtureUrl), 'duplicate copied source mapping')
      if (existsSync(fixture)) readBound(fixture,entry.sha256)
      copies.set(entry.fixtureUrl,{file:null,snapshot,sha256:entry.sha256,fixture})
    }
  }
  return {binding, copies}
}

function recheckCopyMap(copyMap) {
  if (!copyMap) return
  readBound(copyMap.binding.path, copyMap.binding.sha256)
  for (const entry of copyMap.copies.values()) {
    readBound(entry.snapshot, entry.sha256)
    if (entry.file !== null) readBound(entry.file, entry.sha256)
    if (existsSync(entry.fixture)) readBound(entry.fixture, entry.sha256)
  }
}

function sumCheck(before, delta, after, file) {
  assertMatch(before, delta, file)
  assertMatch(before, after, file)
  for (const metric of ['s','f','b']) {
    for (const id of Object.keys(before[metric])) {
      if (metric === 'b') {
        const expected = before[metric][id].map((n, idx) => n + delta[metric][id][idx])
        ensure(expected.every(safeCount), 'branch counter overflow')
        assert.deepEqual(after[metric][id], expected, 'Istanbul branch merge differed from observed sum')
      } else {
        const expected = before[metric][id] + delta[metric][id]
        ensure(safeCount(expected), 'counter overflow')
        assert.equal(after[metric][id], expected, 'Istanbul counter merge differed from observed sum')
      }
    }
  }
}

/**
 * Trusted job inputs only. An explicit manifest binds every allowed source and
 * every report to exact SHA-256. It is not a signature or proof of producer trust.
 * Handles untransformed Node ESM; does not guess remappings or unknown files.
 */
export async function mergeChildCoverage(manifest) {
  ensure(keysAre(manifest, ['root','unit','sources','children']) || keysAre(manifest, ['root','unit','sources','children','dependencyRoots']), 'unexpected manifest fields')
  const root = canonicalPath(manifest.root, 'directory')
  const dependencyRoots = manifest.dependencyRoots ?? []
  ensure(Array.isArray(dependencyRoots) && new Set(dependencyRoots).size === dependencyRoots.length, 'duplicate dependency roots')
  for(const path of dependencyRoots) ensure(basename(canonicalPath(path,'directory')) === 'node_modules', 'dependency root must be canonical node_modules directory')
  ensure(keysAre(manifest.unit, ['path','sha256']), 'invalid unit report reference')
  ensure(Array.isArray(manifest.sources) && manifest.sources.length > 0 && Array.isArray(manifest.children) && manifest.children.length > 0, 'empty report/source manifest')
  const sources = new Map()
  const folded = new Set()
  for (const entry of manifest.sources) {
    ensure(keysAre(entry, ['path','sha256','unit','child']) && typeof entry.unit === 'boolean' && ['merge','ignore','none'].includes(entry.child), 'invalid source entry')
    ensure(entry.unit || entry.child === 'ignore', 'child-only source lacks explicit ignore disposition')
    ensure(entry.child !== 'merge' || entry.unit, 'merge target requires legitimate unit map')
    const file = sourcePath(root, entry.path)
    const caseKey = file.normalize('NFC').toLowerCase()
    ensure(!folded.has(caseKey), 'duplicate/alias source path')
    folded.add(caseKey)
    const bytes = readBound(file, entry.sha256)
    const code = decoder.decode(bytes)
    if (entry.child === 'merge') {
      ensure(extname(file) === '.mjs', 'only untransformed ESM .mjs targets supported')
      ensure(!/sourceMappingURL\s*=/u.test(code), 'source-mapped child input not qualified')
    }
    sources.set(file, { ...entry, code })
  }
  ensure([...sources.values()].some(entry => entry.child === 'merge'), 'no child merge targets')
  const unitBytes = readBound(manifest.unit.path, manifest.unit.sha256)
  const unit = parse(unitBytes)
  ensure(isRecord(unit), 'invalid Vitest report')
  const expectedUnit = [...sources.entries()].filter(([,v]) => v.unit).map(([k]) => k).sort()
  assert.deepEqual(Object.keys(unit).sort(), expectedUnit, 'unexpected/missing unit coverage file')
  for (const file of expectedUnit) verifyFile(unit[file], file)
  const merged = libCoverage.createCoverageMap(structuredClone(unit))
  const seenPaths = new Set([manifest.unit.path])
  const seenHashes = new Set([manifest.unit.sha256])
  const seenChildren = new Set()
  const touched = new Set()
  const childProof = []
  const copyMaps = []
  for (const reference of manifest.children) {
    ensure(isRecord(reference) && Object.hasOwn(reference,'path') && Object.hasOwn(reference,'sha256') && Object.keys(reference).every(k=>['path','sha256','copyMap','ignoredDependencyFiles','ignoredAnonymousScripts'].includes(k)), 'invalid child report reference')
    const identity = childIdentity(reference.path)
    ensure(!seenPaths.has(reference.path) && !seenHashes.has(reference.sha256) && !seenChildren.has(identity), 'duplicate child report/process/hash')
    const bytes = readBound(reference.path, reference.sha256)
    seenPaths.add(reference.path)
    seenHashes.add(reference.sha256)
    seenChildren.add(identity)
    const raw = parse(bytes)
    const copyMap = loadCopyMap(root, reference, sources)
    if (copyMap) copyMaps.push(copyMap)
    ensure(isRecord(raw) && Array.isArray(raw.result), 'invalid child V8 report')
    // Source-map cache is not covered by this utility. It must not be used to
    // infer coordinates; reject files requiring remapping.
    const sourceMapCache = raw['source-map-cache']
    ensure(sourceMapCache === undefined || (isRecord(sourceMapCache) && Object.keys(sourceMapCache).length === 0), 'unexpected source-map cache')
    const dependencies = reference.ignoredDependencyFiles ?? []
    ensure(Array.isArray(dependencies), 'invalid dependency ignore list')
    const allowedDependencies=new Map()
    for(const entry of dependencies) {
      ensure(keysAre(entry,['path','sha256']) && dependencyRoots.some(dep=>belongsTo(dep,entry.path)) && !sources.has(entry.path) && !allowedDependencies.has(entry.path), 'invalid or duplicate dependency ignore')
      readBound(entry.path,entry.sha256); allowedDependencies.set(entry.path,entry.sha256)
    }
    const mappedContext=[...(copyMap?.copies.values()??[])].map(m=>m.file && sources.get(m.file))
    const lintTarget=mappedContext.some(e=>e?.path==='tests/quality/check-staged-lint.mjs' && e.child==='merge') && raw.result.some(script=>{const m=copyMap?.copies.get(script.url);return m?.file && sources.get(m.file)?.path==='tests/quality/check-staged-lint.mjs'})
    const lintContext=lintTarget && mappedContext.some(e=>e?.path==='tests/quality/eslint.config.mjs' && e.child==='ignore')
    const observedSource=path=>raw.result.some(script=>{const m=copyMap?.copies.get(script.url);return m?.file && sources.get(m.file)?.path===path})
    const gitContext=mappedContext.some(e=>e?.path==='tests/quality/git-quality.mjs' && e.child==='merge') && observedSource('tests/quality/git-quality.mjs') && mappedContext.some(e=>e?.path==='tests/quality/native-fixtures/git-quality-contract.mjs' && e.child==='ignore') && observedSource('tests/quality/native-fixtures/git-quality-contract.mjs') && allowedDependencies.has(join(root,'tests/quality/node_modules/eslint/lib/linter/linter.js'))
    const generated=anonymousProof(raw.result,(lintContext||gitContext) && allowedDependencies.has(join(root,'tests/quality/node_modules/ajv/lib/compile/index.js')))
    assert.deepEqual(reference.ignoredAnonymousScripts??[],generated,'anonymous script proof mismatch')
    const observedDependencies=new Set()
    const paths = new Set()
    const rawPaths=new Set()
    const ignored = []
    const convertedFiles = []
    const observedCopies = []
    for (const script of raw.result) {
      ensure(isRecord(script) && typeof script.url === 'string', 'invalid V8 script')
      if (script.url==='') { validateScript(script,null); ignored.push(`anonymous-unattributed:${script.scriptId}`); continue }
      if (script.url.startsWith('node:')) continue
      ensure(script.url.startsWith('file:'), 'unexpected child script protocol')
      const observedFile = fileURLToPath(script.url)
      const alias = ignoredConfigAlias(script.url, base=>{
        const mapped=copyMap?.copies.get(base)
        const entry=mapped?.file && sources.get(mapped.file)
        return entry?.path==='tests/quality/eslint.config.mjs' && entry.child==='ignore'
      })
      ensure(pathToFileURL(observedFile).href === script.url || alias, 'noncanonical child file URL')
      ensure(!rawPaths.has(script.url), 'duplicate child script')
      rawPaths.add(script.url)
      const mapped = copyMap?.copies.get(alias ?? script.url)
      if (mapped) observedCopies.push(alias ?? script.url)
      if (mapped?.file === null) { validateScript(script,null); ignored.push(`fixture:${script.url}`); continue }
      if (allowedDependencies.has(observedFile)) {
        ensure(!mapped, 'dependency also mapped as source')
        validateScript(script,null)
        observedDependencies.add(observedFile)
        ignored.push(`dependency:${observedFile}`)
        continue
      }
      const file = mapped ? mapped.file : observedFile
      // For a copied invocation, every observed file must already be a bound
      // canonical source or an explicitly mapped copy, never inferred by name.
      ensure(sources.has(file), 'unexpected child file outside allowlist')
      ensure(!paths.has(file), 'duplicate child script')
      paths.add(file)
      const entry = sources.get(file)
      ensure(entry.child !== 'none', 'unexpected child execution of unit-only file')
      validateScript(script, entry.code)
      if (entry.child === 'ignore') { ignored.push(alias ? `mtime-alias:${script.url}` : entry.path); continue }
      const data = JSON.parse(JSON.stringify(await convert({ code: entry.code, ast: await parseAstAsync(entry.code), coverage: { functions: script.functions, url: pathToFileURL(file).href }, wrapperLength: 0 })))
      assert.deepEqual(Object.keys(data), [file], 'unexpected converter target')
      assertMatch(unit[file], data[file], file)
      const before = structuredClone(merged.fileCoverageFor(file).toJSON())
      merged.merge(structuredClone(data))
      const after = merged.fileCoverageFor(file).toJSON()
      sumCheck(before, data[file], after, file)
      touched.add(file)
      convertedFiles.push(entry.path)
    }
    ensure(convertedFiles.length > 0, 'child report has no qualified target execution')
    assert.deepEqual([...observedDependencies].sort(),[...allowedDependencies.keys()].sort(),'dependency ignores not exactly observed')
    for(const [path,sha256] of allowedDependencies) readBound(path,sha256)
    recheckCopyMap(copyMap)
    childProof.push({ report: reference.path, sha256: reference.sha256, identity, merged: convertedFiles.sort(), ignored: ignored.sort(), dependencies: dependencies.map(entry=>({...entry})), ...(generated.length?{ignoredAnonymousScripts:generated}:{}), ...(copyMap ? { copyMap: { ...copyMap.binding, observed: observedCopies.sort(), unobserved: [...copyMap.copies.keys()].filter(url=>!observedCopies.includes(url)).sort() } } : {}) })
  }
  const expectedTargets = [...sources.entries()].filter(([,v]) => v.child === 'merge').map(([k]) => k).sort()
  assert.deepEqual([...touched].sort(), expectedTargets, 'missing child target coverage')
  const final = JSON.parse(JSON.stringify(merged.toJSON()))
  assert.deepEqual(Object.keys(final).sort(), expectedUnit, 'merged scope changed')
  for (const file of expectedUnit) {
    verifyFile(final[file], file)
    if (!touched.has(file)) assert.deepEqual(final[file], unit[file], 'unit-only coverage changed')
  }
  // Recheck each source after conversion, and the trusted inputs before emit.
  for (const [file,entry] of sources) readBound(file, entry.sha256)
  readBound(manifest.unit.path, manifest.unit.sha256)
  for (const reference of manifest.children) {readBound(reference.path, reference.sha256); for(const entry of reference.ignoredDependencyFiles ?? []) readBound(entry.path,entry.sha256)}
  for (const copyMap of copyMaps) recheckCopyMap(copyMap)
  const result = {
    coverage: final,
    proof: {
      unitSha256: manifest.unit.sha256,
      sources: manifest.sources.map(entry => ({ ...entry })),
      children: childProof,
      uninstrumentedUnitFiles: expectedUnit.filter(file=>emptyMaps(unit[file])).map(file=>sources.get(file).path),
    },
  }
  verifiedResults.set(result, { sha256: digest(JSON.stringify(result)), manifest: structuredClone(manifest), copyMaps })
  return result
}

/** Create a fresh report directory only after a fully validated merge. */
export function emitReports(result, directory) {
  ensure(typeof directory === 'string' && isAbsolute(directory) && resolve(directory) === directory, 'noncanonical report output path')
  canonicalPath(dirname(directory), 'directory')
  ensure(!existsSync(directory), 'report output directory exists')
  const verified = verifiedResults.get(result)
  ensure(verified && digest(JSON.stringify(result)) === verified.sha256, 'unverified or mutated merged result')
  const manifest = verified.manifest
  for (const entry of manifest.sources) readBound(sourcePath(manifest.root, entry.path), entry.sha256)
  readBound(manifest.unit.path, manifest.unit.sha256)
  for (const reference of manifest.children) {readBound(reference.path, reference.sha256); for(const entry of reference.ignoredDependencyFiles ?? []) readBound(entry.path,entry.sha256)}
  for (const copyMap of verified.copyMaps) recheckCopyMap(copyMap)
  mkdirSync(directory)
  const map = libCoverage.createCoverageMap(structuredClone(result.coverage))
  const context = libReport.createContext({ dir: directory, coverageMap: map })
  for (const name of ['json','json-summary','lcovonly']) reports.create(name).execute(context)
  writeFileSync(join(directory, 'merge-proof.json'), JSON.stringify(result.proof, null, 2) + '\n', { flag: 'wx' })
  verifiedResults.delete(result)
}
