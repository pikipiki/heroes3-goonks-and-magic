import assert from 'node:assert/strict'
import { mkdtempSync,mkdirSync,readFileSync,writeFileSync,readdirSync,realpathSync,copyFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import {spawnSync} from 'node:child_process'
import {before,test} from 'node:test'
import {prepareSubset,readJson,hashFile,writeJson,CLI_OLD_TARGETS,CLI_ALL_TARGETS,CLI_NEW_TARGETS,strictCliComplete,validateCliTargets} from './prepare-cli-subset.mjs'
import {recompose} from './recompose-cli-coverage.mjs'
import {mergeChildCoverage,emitReports} from './child-merge.mjs'

const dir=realpathSync(fileURLToPath(new URL('.',import.meta.url)))
const work=mkdtempSync(join(dir,'fixture-'))
const root=join(work,'src');mkdirSync(root)
const cleanEnv={...process.env};delete cleanEnv.NODE_V8_COVERAGE
const run=(args,env=cleanEnv)=>{const x=spawnSync(process.execPath,args,{cwd:root,env,encoding:'utf8'});assert.ifError(x.error);assert.equal(x.status,0,x.stderr||x.stdout);return x.stdout}
let fullPath, subsetDir, mergedDir, subsetProof, expectedFull, originalHash, manifest, completeDir, allChildren
const targetPaths=CLI_OLD_TARGETS
const allPaths=CLI_ALL_TARGETS
const noFunctionsPath='tests/quality/verify-coverage.mjs'
const noFunctionsSource=`if(process.argv[2]==='no'){console.log('rejected')}else{console.log('accepted')}\n`
const third=join(root,'third.mjs')
const script=`import {pathToFileURL} from 'node:url'\nexport function choose(value){return value==='yes'?'accepted':'rejected'}\nif(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){console.log(choose(process.argv[2]))}\n`

before(async()=>{
  for(const name of allPaths){mkdirSync(dirname(join(root,name)),{recursive:true});writeFileSync(join(root,name),name===noFunctionsPath?noFunctionsSource:script)}
  writeFileSync(third,'export const twice = n => n * 2\n')
  writeFileSync(join(root,'unit.test.mjs'),`import {expect,test} from 'vitest'\n${allPaths.filter(p=>p!==noFunctionsPath).map((p,i)=>`import {choose as f${i}} from './${p}'`).join('\n')}\nimport './${noFunctionsPath}'\nimport {twice} from './third.mjs'\ntest('unit fixture',()=>{${allPaths.filter(p=>p!==noFunctionsPath).map((p,i)=>`expect(f${i}('yes')).toBe('accepted');`).join('')}expect(twice(2)).toBe(4)})\n`)
  const unitDir=join(work,'unit');run([join(dir,'node_modules/vitest/vitest.mjs'),'run','unit.test.mjs','--coverage','--coverage.provider=v8',...allPaths.map(p=>`--coverage.include=${p}`),'--coverage.include=third.mjs','--coverage.reporter=json',`--coverage.reportsDirectory=${unitDir}`,'--maxWorkers=1'])
  // Deliberately negative synthetic non-target input to test exact preservation
  // and explicit disclosure; it is never evidence for real coverage.
  expectedFull=readJson(join(unitDir,'coverage-final.json'))
  expectedFull[third].s['0']=-1
  fullPath=join(work,'full.json');writeJson(fullPath,expectedFull);originalHash=hashFile(fullPath)
  subsetDir=join(work,'subset');subsetProof=prepareSubset(root,fullPath,subsetDir,targetPaths)
  const children=[]
  for(const name of allPaths){
    const childDir=join(work,`raw-${name.split('/').pop()}`);mkdirSync(childDir)
    assert.equal(run([name,'no'],{...cleanEnv,NODE_V8_COVERAGE:childDir}).trim(),'rejected')
    const rawPath=join(childDir,readdirSync(childDir)[0]);children.push({path:rawPath,sha256:hashFile(rawPath)})
  }
  allChildren=children;manifest={root,unit:{path:subsetProof.subsetPath,sha256:subsetProof.subsetSha256},sources:targetPaths.map(path=>({path,sha256:hashFile(join(root,path)),unit:true,child:'merge'})),children:children.slice(0,2)}
  mergedDir=join(work,'merged');writeJson(`${mergedDir}.manifest.json`,manifest)
  emitReports(await mergeChildCoverage(manifest),mergedDir)
})

test('exact subset preserves original maps, counters, input hashes and two selected targets',()=>{
  const subset=readJson(subsetProof.subsetPath)
  assert.deepEqual(Object.keys(subset).sort(),targetPaths.map(p=>join(root,p)).sort())
  for(const path of targetPaths)assert.deepEqual(subset[join(root,path)],expectedFull[join(root,path)])
  assert.equal(hashFile(fullPath),originalHash)
})
test('replays actual children, regenerates authentic full report with unqualified negative non-target disclosed',async()=>{
  completeDir=join(work,'complete');const proof=await recompose(fullPath,join(subsetDir,'subset-proof.json'),mergedDir,completeDir)
  assert.equal(proof.nonTargetFilesVerified,3);assert.equal(proof.gateEligible,false)
  const output=readJson(join(completeDir,'coverage-final.json'))
  assert.deepEqual(output[third],expectedFull[third]);assert.equal(output[third].s['0'],-1)
  const summary=readJson(join(completeDir,'coverage-summary.json'))
  for(const p of targetPaths)for(const m of ['lines','statements','functions','branches'])assert.equal(summary[join(root,p)][m].pct,100)
  const disclose=readJson(join(completeDir,'unqualified-files.json'))
  assert.equal(disclose.negativeFiles.length,1);assert.equal(disclose.negativeFiles[0].path,third);assert.equal(disclose.negativeFiles[0].negative[0].count,-1)
  assert.equal(disclose.allReportedCountersPositiveAndMapsNonempty,false)
  assert.ok(readFileSync(join(completeDir,'lcov.info'),'utf8').includes('BRH:6'))
  assert.equal(hashFile(fullPath),originalHash)
})
test('rejects negative selected raw input and target-list mistakes',()=>{
  const bad=structuredClone(expectedFull);bad[join(root,targetPaths[0])].s['0']=-1
  const p=join(work,'bad-negative.json');writeJson(p,bad)
  assert.throws(()=>prepareSubset(root,p,join(work,'bad-negative-out'),targetPaths),/negative target/)
  assert.throws(()=>prepareSubset(root,fullPath,join(work,'bad-duplicate-out'),[targetPaths[0],targetPaths[0]]),/duplicate/)
  assert.throws(()=>prepareSubset(root,fullPath,join(work,'bad-missing-out'),[targetPaths[0],'missing.mjs']))
})
test('rejects tampered full or subset proof and enforces no overwrite',async()=>{
  const proofPath=join(subsetDir,'subset-proof.json')
  await assert.rejects(recompose(fullPath,proofPath,mergedDir,completeDir),/exists/)
  const before=readFileSync(fullPath);writeFileSync(fullPath,JSON.stringify({...expectedFull,unknown:{}}))
  try{await assert.rejects(recompose(fullPath,proofPath,mergedDir,join(work,'tampered-full')),/SHA-256 mismatch/)}finally{writeFileSync(fullPath,before)}
  const changed=structuredClone(subsetProof);changed.subsetSha256='0'.repeat(64)
  const badProof=join(work,'bad-proof.json');writeJson(badProof,changed)
  await assert.rejects(recompose(fullPath,badProof,mergedDir,join(work,'tampered-subset')),/SHA-256 mismatch/)
})
test('rejects fabricated merged counters and fabricated proof by independent child replay',async()=>{
  const path=join(mergedDir,'coverage-final.json'),old=readFileSync(path),changed=readJson(path);changed[join(root,targetPaths[0])].s['0']+=100
  writeFileSync(path,JSON.stringify(changed));try{await assert.rejects(recompose(fullPath,join(subsetDir,'subset-proof.json'),mergedDir,join(work,'tampered-merged')),/differs from independently replayed/)}finally{writeFileSync(path,old)}
  const proofPath=join(mergedDir,'merge-proof.json'),before=readFileSync(proofPath),bad=readJson(proofPath);bad.children[0].sha256='0'.repeat(64)
  writeFileSync(proofPath,JSON.stringify(bad));try{await assert.rejects(recompose(fullPath,join(subsetDir,'subset-proof.json'),mergedDir,join(work,'tampered-proof')),/differs from independently replayed/)}finally{writeFileSync(proofPath,before)}
})
test('rejects mutated canonical source and incompatible child manifest targets',async()=>{
  const p=join(root,targetPaths[0]),old=readFileSync(p);writeFileSync(p,`${script}\n`)
  try{await assert.rejects(recompose(fullPath,join(subsetDir,'subset-proof.json'),mergedDir,join(work,'tampered-source')),/source SHA-256 mismatch/)}finally{writeFileSync(p,old)}
  const manifestPath=`${mergedDir}.manifest.json`,original=readFileSync(manifestPath),bad=structuredClone(manifest);bad.sources[0].child='ignore'
  writeFileSync(manifestPath,JSON.stringify(bad));try{await assert.rejects(recompose(fullPath,join(subsetDir,'subset-proof.json'),mergedDir,join(work,'wrong-targets')),/unexpected child target set/)}finally{writeFileSync(manifestPath,original)}
})

let fourResult
test('actual four-target corpus includes original pair and structural verify CLI zero functions',async()=>{
  const subset=prepareSubset(root,fullPath,join(work,'subset-four'),allPaths)
  const fourManifest={root,unit:{path:subset.subsetPath,sha256:subset.subsetSha256},sources:allPaths.map(path=>({path,sha256:hashFile(join(root,path)),unit:true,child:'merge'})),children:allChildren}
  const merged=join(work,'merged-four');writeJson(`${merged}.manifest.json`,fourManifest);emitReports(await mergeChildCoverage(fourManifest),merged)
  const dest=join(work,'complete-four');const proof=await recompose(fullPath,join(work,'subset-four','subset-proof.json'),merged,dest)
  assert.equal(proof.nonTargetFilesVerified,1);assert.equal(proof.targets.length,4);fourResult=readJson(join(dest,'coverage-final.json'))
  for(const p of allPaths){const summary=proof.targetSummary[join(root,p)];for(const m of ['lines','statements','functions','branches'])assert.equal(summary[m].pct,100)}
  assert.equal(proof.targetSummary[join(root,noFunctionsPath)].functions.total,0)
  assert.deepEqual(fourResult[third],expectedFull[third])
})
test('rejects new-only pair, arbitrary mix and three targets',()=>{
  assert.throws(()=>validateCliTargets(CLI_NEW_TARGETS),/exact original pair or union/)
  assert.throws(()=>validateCliTargets([targetPaths[0],CLI_NEW_TARGETS[0]]),/exact original pair or union/)
  assert.throws(()=>validateCliTargets(allPaths.slice(0,3)),/exact original pair or union/)
})
test('zero functions only for structural verify-coverage, never another CLI or an empty branch denominator',()=>{
  const verify=join(root,noFunctionsPath),otherCli=join(root,targetPaths[0])
  const zero=structuredClone(fourResult[verify]);zero.path=otherCli
  assert.throws(()=>strictCliComplete(root,targetPaths[0],otherCli,zero),/functions/)
  const noBranches=structuredClone(fourResult[verify]);noBranches.branchMap={};noBranches.b={}
  assert.throws(()=>strictCliComplete(root,noFunctionsPath,verify,noBranches),/branches/)
  const old=readFileSync(verify);writeFileSync(verify,`${noFunctionsSource}function unexpected(){}\n`)
  try{assert.throws(()=>strictCliComplete(root,noFunctionsPath,verify,fourResult[verify]),/structural/)}finally{writeFileSync(verify,old)}
})

test('prepare-subset executable accepts exact targets and rejects missing arguments',()=>{
  const env={...cleanEnv}
  // Only the actual generic CLI is instrumented; setup fixture children retain their separate captures.
  if(process.env.NODE_V8_COVERAGE)env.NODE_V8_COVERAGE=process.env.NODE_V8_COVERAGE
  const cli=join(dir,'prepare-cli-subset.mjs')
  const dest=join(work,'subset-cli-entry')
  const proof=JSON.parse(run([cli,root,fullPath,dest,...allPaths],env))
  assert.equal(proof.targets.length,4)
  assert.deepEqual(readJson(proof.subsetPath),Object.fromEntries(allPaths.map(p=>[join(root,p),expectedFull[join(root,p)]])))
  const missing=spawnSync(process.execPath,[cli],{cwd:root,env,encoding:'utf8'})
  assert.ifError(missing.error);assert.notEqual(missing.status,0);assert.match(missing.stderr,/usage: node prepare-cli-subset/)
})

test('recompose CLI emits the same report as its direct entry point', () => {
  const outputPath = join(work, 'complete-from-cli')
  const result = run([
    join(dir, 'recompose-cli-coverage.mjs'),
    fullPath,
    join(subsetDir, 'subset-proof.json'),
    mergedDir,
    outputPath,
  ], process.env)
  assert.deepEqual(readJson(join(outputPath, 'coverage-final.json')), readJson(join(completeDir, 'coverage-final.json')))
  assert.deepEqual(JSON.parse(result), readJson(join(outputPath, 'recomposition-proof.json')))
  assert.equal(hashFile(fullPath), originalHash)
})

test('recompose CLI rejects each missing argument and excess arguments', () => {
  const command = join(dir, 'recompose-cli-coverage.mjs')
  const args = [fullPath, join(subsetDir, 'subset-proof.json'), mergedDir, join(work, 'invalid-cli-output')]
  for (const invalid of [[], args.slice(0, 1), args.slice(0, 2), args.slice(0, 3), [...args, 'extra']]) {
    const execution = spawnSync(process.execPath, [command, ...invalid], { cwd: root, env: process.env, encoding: 'utf8' })
    assert.ifError(execution.error)
    assert.equal(execution.status, 1)
    assert.equal(execution.stdout, '')
    assert.match(execution.stderr, /usage: node recompose-cli-coverage\.mjs/u)
  }
  assert.equal(hashFile(fullPath), originalHash)
})

for (const state of ['empty', 'zero']) {
  test(`recomposition discloses an unselected ${state} map without altering the input`, async () => {
    const variants = {
      empty: { path: third, statementMap: {}, fnMap: {}, branchMap: {}, s: {}, f: {}, b: {} },
      zero: structuredClone(expectedFull[third]),
    }
    variants.zero.s['0'] = 0
    const input = join(work, `full-${state}.json`)
    const selected = Object.fromEntries(targetPaths.map(relative => {
      const file = join(root, relative)
      return [file, expectedFull[file]]
    }))
    writeJson(input, { ...selected, [third]: variants[state] })
    const beforeHash = hashFile(input)
    const subset = join(work, `subset-${state}`)
    const proof = prepareSubset(root, input, subset, targetPaths)
    const merged = join(work, `merged-${state}`)
    const request = { ...manifest, unit: { path: proof.subsetPath, sha256: proof.subsetSha256 } }
    writeJson(`${merged}.manifest.json`, request)
    emitReports(await mergeChildCoverage(request), merged)
    const destination = join(work, `complete-${state}`)
    const result = await recompose(input, join(subset, 'subset-proof.json'), merged, destination)
    const disclosure = readJson(join(destination, 'unqualified-files.json'))
    assert.deepEqual(disclosure.negativeFiles, [])
    assert.deepEqual(disclosure.uninstrumentedFiles, state === 'empty' ? [third] : [])
    assert.deepEqual(disclosure.incompleteFiles, state === 'zero' ? [third] : [])
    assert.equal(result.gateEligible, false)
    assert.deepEqual(readJson(join(destination, 'coverage-final.json'))[third], variants[state])
    assert.equal(hashFile(input), beforeHash)
  })
}

test('recompose rechecks the actual copy map and dependency bound to a child run', async () => {
  const invocation = join(work, 'recompose-copy-invocation')
  const target = targetPaths[0]
  const copied = join(invocation, 'repo', target)
  const snapshot = join(invocation, 'sources', target)
  const rawFolder = join(invocation, 'raw')
  const dependencyRoot = join(invocation, 'node_modules')
  const dependencyPath = join(dependencyRoot, 'preload.mjs')
  for (const folder of [dirname(copied), dirname(snapshot), rawFolder, dependencyRoot]) {
    mkdirSync(folder, { recursive: true })
  }
  copyFileSync(join(root, target), copied)
  copyFileSync(copied, snapshot)
  const sourceHash = hashFile(copied)
  assert.equal(hashFile(snapshot), sourceHash)
  writeFileSync(dependencyPath, 'export const found = true\n')
  const mapPath = join(invocation, 'source-map.json')
  writeJson(mapPath, {
    version: 1,
    files: [{
      projectPath: target,
      fixtureUrl: pathToFileURL(copied).href,
      sha256: sourceHash,
      snapshotPath: `sources/${target}`,
    }],
  })
  const dependency = { path: dependencyPath, sha256: hashFile(dependencyPath) }
  assert.equal(run(['--import', dependencyPath, copied, 'no'], { ...cleanEnv, NODE_V8_COVERAGE: rawFolder }).trim(), 'rejected')
  assert.equal(hashFile(copied), sourceHash)
  const rawPath = join(rawFolder, readdirSync(rawFolder)[0])
  const request = {
    ...manifest,
    dependencyRoots: [dependencyRoot],
    children: [
      {
        path: rawPath,
        sha256: hashFile(rawPath),
        copyMap: { path: mapPath, sha256: hashFile(mapPath) },
        ignoredDependencyFiles: [dependency],
      },
      manifest.children[1],
    ],
  }
  const folder = join(work, 'merged-recompose-bound')
  writeJson(`${folder}.manifest.json`, request)
  const merge = await mergeChildCoverage(request)
  assert.deepEqual(merge.proof.children[0].dependencies, [dependency])
  assert.equal(merge.proof.children[0].copyMap.sha256, hashFile(mapPath))
  emitReports(merge, folder)
  const dest = join(work, 'complete-recompose-bound')
  const proof = await recompose(fullPath, join(subsetDir, 'subset-proof.json'), folder, dest)
  assert.equal(proof.gateEligible, false)
  assert.deepEqual(readJson(join(dest, 'coverage-final.json')), readJson(join(completeDir, 'coverage-final.json')))
  assert.equal(hashFile(fullPath), originalHash)
})

test('actual CLI manifest distinguishes selected, unit-only and child-only sources', async () => {
  const { buildManifest } = await import('./merge-actual-cli.mjs')
  const observedOnly = 'observed-only.mjs'
  writeFileSync(join(root, observedOnly), 'export const observed = true\n')
  const captureRoot = join(work, 'actual-cohort-capture')
  mkdirSync(captureRoot)

  for (const [index, name] of [...targetPaths, 'third.mjs', observedOnly].entries()) {
    const invocation = join(captureRoot, `invocation-${index}`)
    const snapshotPath = `sources/${name}`
    const sourcePath = join(root, name)
    const snapshot = join(invocation, snapshotPath)
    const executable = join(invocation, 'copy', name)
    const raw = join(invocation, 'raw')
    for (const folder of [dirname(snapshot), dirname(executable), raw]) {
      mkdirSync(folder, { recursive: true })
    }
    copyFileSync(sourcePath, snapshot)
    copyFileSync(sourcePath, executable)
    const sha256 = hashFile(sourcePath)
    assert.equal(hashFile(snapshot), sha256)
    assert.equal(hashFile(executable), sha256)
    writeJson(join(invocation, 'source-map.json'), {
      version: 1,
      files: [{ projectPath: name, fixtureUrl: pathToFileURL(executable).href, sha256, snapshotPath }],
    })
    const childEnv = { ...cleanEnv, NODE_V8_COVERAGE: raw }
    const selected = index < targetPaths.length
    assert.equal(run([executable, 'no'], childEnv).trim(), selected ? 'rejected' : '')
    if (index === 0) assert.equal(run([executable, 'yes'], childEnv).trim(), 'accepted')
    assert.equal(hashFile(executable), sha256)
  }

  const unitPath = join(work, 'unit', 'coverage-final.json')
  const unitHash = hashFile(unitPath)
  const { manifest: planned, omitted } = buildManifest(root, unitPath, captureRoot, targetPaths)
  assert.equal(planned.children.length, 3)
  assert.equal(omitted.length, 2)
  assert.deepEqual(planned.sources.filter(({ path }) => path === 'third.mjs' || path === observedOnly), [
    { path: observedOnly, sha256: hashFile(join(root, observedOnly)), unit: false, child: 'ignore' },
    { path: 'third.mjs', sha256: hashFile(third), unit: true, child: 'ignore' },
  ])
  assert.throws(() => buildManifest(root, unitPath, captureRoot, []), /missing or duplicate explicit targets/)
  const destination = join(work, 'actual-cohort-merged')
  const runResult = JSON.parse(run([
    join(dir, 'merge-actual-cli.mjs'), root, unitPath, captureRoot, destination, ...targetPaths,
  ], process.env))
  assert.equal(runResult.primary, planned.children.length)
  assert.equal(runResult.omitted, omitted.length)
  assert.deepEqual(readJson(`${destination}.manifest.json`), planned)
  assert.deepEqual(readJson(`${destination}.omitted.json`), omitted)
  const coverage = readJson(join(destination, 'coverage-final.json'))
  assert.deepEqual(coverage[third], readJson(unitPath)[third])
  assert.equal(Object.hasOwn(coverage, join(root, observedOnly)), false)
  assert.equal(hashFile(unitPath), unitHash)
})
