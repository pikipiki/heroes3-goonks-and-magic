import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync, symlinkSync, copyFileSync, rmSync } from 'node:fs'
import { basename, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { spawnSync } from 'node:child_process'
import { before, test } from 'node:test'
import { mergeChildCoverage, emitReports } from './child-merge.mjs'

const dir = realpathSync(fileURLToPath(new URL('.', import.meta.url)))
const work = mkdtempSync(join(dir,'fixture-'))
const root = join(work,'src')
mkdirSync(root)
const digest = value=>createHash('sha256').update(value).digest('hex')
const sha = path=>digest(readFileSync(path))
const write = (filename,content)=>writeFileSync(join(root,filename),content)
const json = path=>JSON.parse(readFileSync(path,'utf8'))
const cleanEnv = { ...process.env }
delete cleanEnv.NODE_V8_COVERAGE
let manifest
let unitData
let next = 0
let output

function execute(args,env=cleanEnv) {
  const child = spawnSync(process.execPath,args,{ cwd:root,env,encoding:'utf8' })
  assert.ifError(child.error)
  assert.equal(child.status,0,child.stderr || child.stdout)
  return child.stdout
}

before(()=>{
  write('cli.mjs',`import { pathToFileURL } from 'node:url'\nimport { identity } from './helper.mjs'\nexport function choose(value) {\n  return value === 'yes' ? 'accepted' : 'rejected'\n}\nif (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {\n  console.log(identity(choose(process.argv[2])))\n}\n`)
  write('helper.mjs',`export function identity(value) { return value }\n`)
  write('unit-only.mjs',`export const twice = n => n * 2\n`)
  write('unit.test.mjs',`import { expect,test } from 'vitest'\nimport {choose} from './cli.mjs'\nimport {twice} from './unit-only.mjs'\ntest('unit',()=>{expect(choose('yes')).toBe('accepted');expect(twice(2)).toBe(4)})\n`)
  const vDir = join(work,'vitest')
  execute([join(dir,'node_modules/vitest/vitest.mjs'),'run','unit.test.mjs','--coverage','--coverage.provider=v8','--coverage.include=cli.mjs','--coverage.include=unit-only.mjs','--coverage.reporter=json',`--coverage.reportsDirectory=${vDir}`,'--maxWorkers=1'])
  const children=[]
  for(const [value,expected] of [['no','rejected'],['yes','accepted']]) {
    const childDir = join(work,`child-${value}`)
    mkdirSync(childDir)
    assert.equal(execute(['cli.mjs',value],{ ...cleanEnv,NODE_V8_COVERAGE:childDir }).trim(),expected)
    const reports = readdirSync(childDir).filter(name=>name.endsWith('.json'))
    assert.equal(reports.length,1)
    const path = join(childDir,reports[0]); children.push({path,sha256:sha(path)})
  }
  const unitPath = join(vDir,'coverage-final.json')
  unitData = json(unitPath)
  manifest = { root,unit:{path:unitPath,sha256:sha(unitPath)},sources:[
      {path:'cli.mjs',sha256:sha(join(root,'cli.mjs')),unit:true,child:'merge'},
      {path:'unit-only.mjs',sha256:sha(join(root,'unit-only.mjs')),unit:true,child:'none'},
      {path:'helper.mjs',sha256:sha(join(root,'helper.mjs')),unit:false,child:'ignore'},
    ],children }
})

// Negative fixtures are deliberately malformed to assert denial; never emitted
// as merged coverage evidence. Each mutated report gets its own trusted test hash.
function changedUnit(change) {
  const data = structuredClone(unitData); change(data)
  const path = join(work,`bad-unit-${next++}.json`); writeFileSync(path,JSON.stringify(data))
  return { ...manifest, unit:{path,sha256:sha(path)} }
}
function changedChild(change) {
  const data = json(manifest.children[0].path); change(data)
  const location = join(work,`bad-child-${next++}`);mkdirSync(location)
  const path = join(location,basename(manifest.children[0].path));writeFileSync(path,JSON.stringify(data))
  return {...manifest,children:[{path,sha256:sha(path)}]}
}

test('merges two independently executed actual Node children plus Vitest and preserves unit-only coverage',async()=>{
  const result = await mergeChildCoverage(manifest)
  const cli = result.coverage[join(root,'cli.mjs')]
  assert.deepEqual(cli.b['0'],[2,1])
  assert.deepEqual(cli.b['1'],[2,1])
  assert.deepEqual(result.coverage[join(root,'unit-only.mjs')],unitData[join(root,'unit-only.mjs')])
  assert.equal(result.proof.children.length,2)
  assert.ok(result.proof.children.every(x=>x.ignored.includes('helper.mjs')))
  output=join(work,'merged')
  emitReports(result,output)
  const summary=json(join(output,'coverage-summary.json'))[join(root,'cli.mjs')]
  for(const metric of ['lines','statements','functions','branches']) assert.equal(summary[metric].pct,100)
  assert.ok(readFileSync(join(output,'lcov.info'),'utf8').includes('BRH:6'))
})

test('rejects output overwrite',()=>assert.throws(()=>emitReports({coverage:unitData},output),/exists/))
test('rejects duplicate same report and process identity',async()=>{
  await assert.rejects(mergeChildCoverage({...manifest,children:[manifest.children[0],manifest.children[0]]}),/duplicate/)
  const dup = join(work,'duplicate');mkdirSync(dup)
  const original=manifest.children[0].path;const path=join(dup,basename(original).replace(/-\d+-\d+\.json$/u,'-9999999999999-0.json'))
  copyFileSync(original,path)
  await assert.rejects(mergeChildCoverage({...manifest,children:[manifest.children[0],{path,sha256:sha(path)}]}),/duplicate/)
})
test('rejects unlisted actual imported child file',async()=>assert.rejects(mergeChildCoverage({...manifest,sources:manifest.sources.filter(x=>x.path!=='helper.mjs')}),/outside allowlist/))
test('rejects mismatched source/report SHA-256',async()=>{
  const sources=structuredClone(manifest.sources);sources[0].sha256='0'.repeat(64)
  await assert.rejects(mergeChildCoverage({...manifest,sources}),/SHA-256 mismatch/)
  await assert.rejects(mergeChildCoverage({...manifest,children:[{...manifest.children[0],sha256:'0'.repeat(64)}]}),/SHA-256 mismatch/)
})
test('rejects symlink source and symlink report paths',async()=>{
  symlinkSync(join(root,'cli.mjs'),join(root,'alias.mjs'))
  const sources=structuredClone(manifest.sources);sources[0].path='alias.mjs'
  await assert.rejects(mergeChildCoverage({...manifest,sources}),/symlink/)
  const dir=join(work,'linked');mkdirSync(dir)
  const path=join(dir,basename(manifest.children[0].path));symlinkSync(manifest.children[0].path,path)
  await assert.rejects(mergeChildCoverage({...manifest,children:[{path,sha256:manifest.children[0].sha256}]}),/symlink/)
})
test('rejects unexpected unit file or missing required unit file',async()=>{
  await assert.rejects(mergeChildCoverage(changedUnit(data=>{data[join(root,'unknown.mjs')]=data[join(root,'cli.mjs')]})),/unexpected\/missing unit/)
  await assert.rejects(mergeChildCoverage(changedUnit(data=>{delete data[join(root,'unit-only.mjs')]})),/unexpected\/missing unit/)
})
test('refuses mismatched maps and invalid unit counters',async()=>{
  await assert.rejects(mergeChildCoverage(changedUnit(data=>{data[join(root,'cli.mjs')].statementMap['0'].start.line+=1})),/incompatible statementMap/)
  await assert.rejects(mergeChildCoverage(changedUnit(data=>{data[join(root,'cli.mjs')].b['0'][0]=-1})),/invalid branch counter/)
})
test('refuses negative child counters and repeated target script',async()=>{
  await assert.rejects(mergeChildCoverage(changedChild(data=>{data.result.find(x=>x.url.endsWith('/cli.mjs')).functions[0].ranges[0].count=-1})),/invalid V8 range/)
  await assert.rejects(mergeChildCoverage(changedChild(data=>{data.result.push(data.result.find(x=>x.url.endsWith('/cli.mjs')))})),/duplicate child script/)
})
test('refuses unknown protocol, mapped scripts and missing target execution',async()=>{
  await assert.rejects(mergeChildCoverage(changedChild(data=>{data.result.push({url:'https://example.invalid/fixture.mjs'})})),/unexpected child script protocol/)
  await assert.rejects(mergeChildCoverage(changedChild(data=>{data['source-map-cache']={unexpected:{}}})),/source-map cache/)
  await assert.rejects(mergeChildCoverage(changedChild(data=>{data.result=data.result.filter(x=>!x.url.endsWith('/cli.mjs'))})),/no qualified target/)
})
test('refuses all-empty uninstrumented target rather than promoting metric totals',async()=>{
  const changed=changedUnit(data=>{const target=data[join(root,'cli.mjs')];for(const k of ['statementMap','fnMap','branchMap','s','f','b'])target[k]={}})
  await assert.rejects(mergeChildCoverage(changed),/all-empty mapping/)
})
test('accepts legitimate zero-hit counters with nonempty exact maps but never invents missed branches',async()=>{
  const changed=changedUnit(data=>{const target=data[join(root,'cli.mjs')];for(const k of ['s','f'])for(const i of Object.keys(target[k]))target[k][i]=0;for(const i of Object.keys(target.b))target.b[i]=target.b[i].map(()=>0)})
  // Deliberately zeroed unit input as a guard test only; never saved/emitted as evidence.
  const result=await mergeChildCoverage(changed)
  const cli=result.coverage[join(root,'cli.mjs')]
  assert.deepEqual(cli.b['0'],[1,1])
  assert.deepEqual(cli.b['1'],[2,0])
})

test('rejects emission of arbitrary or mutated coverage results',async()=>{
  assert.throws(()=>emitReports({coverage:unitData},join(work,'unverified')),/unverified/)
  const result=await mergeChildCoverage(manifest)
  result.coverage[join(root,'cli.mjs')].b['0'][0]+=1
  assert.throws(()=>emitReports(result,join(work,'mutated')),/mutated/)
})

// Independent fixture copy, actual execution, then retained exact-byte snapshots.
let copiedManifest
test('remaps exact copied source URL via verified retained snapshots after fixture deletion',async()=>{
  const invocation=join(work,'invocation-copy');mkdirSync(invocation)
  const actual=join(invocation,'repo');mkdirSync(actual)
  const snapshots=join(invocation,'sources');mkdirSync(snapshots)
  const raw=join(invocation,'raw');mkdirSync(raw)
  const files=[]
  for(const name of ['cli.mjs','helper.mjs']) {
    const from=join(root,name), copy=join(actual,name), snap=join(snapshots,name)
    copyFileSync(from,copy);copyFileSync(copy,snap)
    assert.equal(sha(from),sha(copy));assert.equal(sha(copy),sha(snap))
    files.push({projectPath:name,fixtureUrl:pathToFileURL(copy).href,sha256:sha(copy),snapshotPath:`sources/${name}`})
  }
  assert.equal(execute([join(actual,'cli.mjs'),'no'],{...cleanEnv,NODE_V8_COVERAGE:raw}).trim(),'rejected')
  for(const item of files) assert.equal(sha(fileURLToPath(item.fixtureUrl)),item.sha256)
  rmSync(actual,{recursive:true})
  const path=join(invocation,'source-map.json');writeFileSync(path,JSON.stringify({version:1,files}))
  const rawPath=join(raw,readdirSync(raw)[0]);copiedManifest={...manifest,children:[{path:rawPath,sha256:sha(rawPath),copyMap:{path,sha256:sha(path)}}]}
  const result=await mergeChildCoverage(copiedManifest)
  assert.deepEqual(result.coverage[join(root,'cli.mjs')].b['0'],[1,1])
  assert.ok(result.proof.children[0].copyMap.observed.some(url=>url.endsWith('cli.mjs')))
  assert.equal(result.proof.children[0].copyMap.unobserved.length,0)
})
test('rejects copied snapshot and map identity mismatches',async()=>{
  const mapRef=copiedManifest.children[0].copyMap
  const snapshot=join(mapRef.path,'..','sources','cli.mjs')
  const original=readFileSync(snapshot)
  writeFileSync(snapshot,'not same file')
  try {await assert.rejects(mergeChildCoverage(copiedManifest),/SHA-256 mismatch/)} finally { writeFileSync(snapshot,original) }
  const clone=structuredClone(copiedManifest);clone.children[0].copyMap.sha256='f'.repeat(64)
  await assert.rejects(mergeChildCoverage(clone),/SHA-256 mismatch/)
})

test('adapter selects actual mapped CLI and records exact external dependency and generated fixture ignores',()=>{
  const base=join(work,'adapter-policy');mkdirSync(base)
  const repo=join(base,'checkout');mkdirSync(repo)
  const nm=join(repo,'node_modules');mkdirSync(nm)
  const pkg=join(nm,'synthetic-dep');mkdirSync(pkg)
  writeFileSync(join(pkg,'package.json'),JSON.stringify({name:'synthetic-dep',type:'module',exports:'./index.mjs'}))
  writeFileSync(join(pkg,'index.mjs'),'export const identity = value => value\n')
  const code=`import {pathToFileURL} from 'node:url'\nimport {identity} from 'synthetic-dep'\nimport {enabled} from './generated.mjs'\nexport function choose(value) { return value === 'yes' ? 'accepted' : 'rejected' }\nif (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {\n  console.log(identity(choose(process.argv[2])) + enabled)\n}\n`
  writeFileSync(join(repo,'cli.mjs'),code)
  writeFileSync(join(repo,'generated.mjs'),"export const enabled = 'local'\n")
  // Vitest package resolution without symlinking the entire dependency root.
  const vitestPackage=realpathSync(join(dir,'node_modules/vitest'))
  symlinkSync(vitestPackage,join(nm,'vitest'))
  writeFileSync(join(repo,'unit.test.mjs'),"import { expect,test } from 'vitest'\nimport {choose} from './cli.mjs'\ntest('unit',()=>expect(choose('yes')).toBe('accepted'))\n")
  const unitDir=join(base,'unit')
  const unit=spawnSync(process.execPath,[join(dir,'node_modules/vitest/vitest.mjs'),'run','unit.test.mjs','--coverage','--coverage.provider=v8','--coverage.include=cli.mjs','--coverage.reporter=json',`--coverage.reportsDirectory=${unitDir}`,'--maxWorkers=1'],{cwd:repo,env:cleanEnv,encoding:'utf8'})
  assert.equal(unit.status,0,unit.stderr||unit.stdout)
  const capture=join(base,'capture');mkdirSync(capture)
  const invocation=join(capture,'invocation-test');mkdirSync(invocation)
  const fixture=join(invocation,'repo');mkdirSync(fixture)
  const raw=join(invocation,'raw');mkdirSync(raw)
  const snapshots=join(invocation,'sources');mkdirSync(snapshots)
  const ignored=join(invocation,'ignored');mkdirSync(ignored)
  writeFileSync(join(fixture,'cli.mjs'),code)
  writeFileSync(join(fixture,'generated.mjs'),"export const enabled = 'fixture'\n")
  symlinkSync(nm,join(fixture,'node_modules'))
  copyFileSync(join(fixture,'cli.mjs'),join(snapshots,'cli.mjs'))
  copyFileSync(join(fixture,'generated.mjs'),join(ignored,'generated.mjs'))
  const map={version:1,files:[{projectPath:'cli.mjs',fixtureUrl:pathToFileURL(join(fixture,'cli.mjs')).href,sha256:sha(join(fixture,'cli.mjs')),snapshotPath:'sources/cli.mjs'}],ignored:[{fixtureUrl:pathToFileURL(join(fixture,'generated.mjs')).href,sha256:sha(join(fixture,'generated.mjs')),snapshotPath:'ignored/generated.mjs'}]}
  writeFileSync(join(invocation,'source-map.json'),JSON.stringify(map))
  assert.equal(execute([join(fixture,'cli.mjs'),'no'],{...cleanEnv,NODE_V8_COVERAGE:raw}).trim(),'rejectedfixture')
  for(const entry of [...map.files,...map.ignored]) assert.equal(sha(fileURLToPath(entry.fixtureUrl)),entry.sha256)
  rmSync(fixture,{recursive:true})
  const output=join(base,'merged')
  assert.ok(execute([join(dir,'merge-actual-cli.mjs'),repo,join(unitDir,'coverage-final.json'),capture,output,'cli.mjs']).includes('"pct": 100'))
  const proof=json(join(output,'merge-proof.json'))
  assert.ok(proof.children[0].ignored.some(x=>x.startsWith('fixture:')&&x.endsWith('/generated.mjs')))
  assert.deepEqual(proof.children[0].dependencies,[{path:join(pkg,'index.mjs'),sha256:sha(join(pkg,'index.mjs'))}])
})

test('validates retained live copied and ignored fixture bytes before and after merge',async()=>{
  const invocation=join(work,'invocation-live');mkdirSync(invocation)
  const actual=join(invocation,'repo');mkdirSync(actual)
  const snapshots=join(invocation,'sources');mkdirSync(snapshots)
  const ignored=join(invocation,'ignored');mkdirSync(ignored)
  const raw=join(invocation,'raw');mkdirSync(raw)
  const files=[],ignoredEntries=[]
  for(const [name,dest,list] of [['cli.mjs',snapshots,files],['helper.mjs',ignored,ignoredEntries]]) {
    const from=join(root,name), copy=join(actual,name), snap=join(dest,name)
    copyFileSync(from,copy);copyFileSync(copy,snap)
    assert.equal(sha(from),sha(copy));assert.equal(sha(copy),sha(snap))
    const entry={fixtureUrl:pathToFileURL(copy).href,sha256:sha(copy),snapshotPath:`${basename(dest)}/${name}`}
    list.push(list===files?{...entry,projectPath:name}:entry)
  }
  assert.equal(execute([join(actual,'cli.mjs'),'no'],{...cleanEnv,NODE_V8_COVERAGE:raw}).trim(),'rejected')
  const path=join(invocation,'source-map.json');writeFileSync(path,JSON.stringify({version:1,files,ignored:ignoredEntries}))
  const rawPath=join(raw,readdirSync(raw)[0]);const sourceBound={...manifest,children:[{path:rawPath,sha256:sha(rawPath),copyMap:{path,sha256:sha(path)}}]}
  const result=await mergeChildCoverage(sourceBound)
  assert.deepEqual(result.coverage[join(root,'cli.mjs')].b['0'],[1,1])
  assert.deepEqual(result.proof.children[0].copyMap.unobserved,[])
  assert.ok(result.proof.children[0].ignored.includes(`fixture:${ignoredEntries[0].fixtureUrl}`))
  for(const item of [...files,...ignoredEntries]){
    const fixture=fileURLToPath(item.fixtureUrl),original=readFileSync(fixture)
    writeFileSync(fixture,`${original}\n// changed after capture`)
    try{await assert.rejects(mergeChildCoverage(sourceBound),/SHA-256 mismatch/)}finally{writeFileSync(fixture,original)}
  }
})

test('preserves and discloses an uninstrumented unit-only fixture', async () => {
  const relativePath = 'empty-unit-only.mjs'
  const sourcePath = join(root, relativePath)
  write(relativePath, '')
  const empty = { path: sourcePath, statementMap: {}, fnMap: {}, branchMap: {}, s: {}, f: {}, b: {} }
  const input = join(work, 'empty-unit-map.json')
  writeFileSync(input, JSON.stringify({ ...unitData, [sourcePath]: empty }))
  const inputHash = sha(input)
  const request = {
    ...manifest,
    unit: { path: input, sha256: inputHash },
    sources: [...manifest.sources, { path: relativePath, sha256: sha(sourcePath), unit: true, child: 'none' }],
  }
  const result = await mergeChildCoverage(request)
  assert.deepEqual(result.proof.uninstrumentedUnitFiles, [relativePath])
  assert.deepEqual(result.coverage[sourcePath], empty)
  const destination = join(work, 'merged-empty-unit')
  emitReports(result, destination)
  assert.deepEqual(json(join(destination, 'coverage-final.json'))[sourcePath], empty)
  assert.equal(sha(input), inputHash)
})
