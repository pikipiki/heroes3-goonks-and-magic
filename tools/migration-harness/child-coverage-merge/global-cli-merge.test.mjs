import assert from 'node:assert/strict'
import { mkdtempSync,mkdirSync,readFileSync,writeFileSync,readdirSync,realpathSync,copyFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {spawnSync} from 'node:child_process'
import {before,test} from 'node:test'
import {prepareSubset,readJson,hashFile,writeJson} from './prepare-cli-subset.mjs'
import {recompose} from './recompose-cli-coverage.mjs'
import {mergeChildCoverage,emitReports} from './child-merge.mjs'

const dir=realpathSync(fileURLToPath(new URL('.',import.meta.url)))
const work=mkdtempSync(join(dir,'fixture-'))
const root=join(work,'src');mkdirSync(root)
const cleanEnv={...process.env};delete cleanEnv.NODE_V8_COVERAGE
const run=(args,env=cleanEnv)=>{const x=spawnSync(process.execPath,args,{cwd:root,env,encoding:'utf8'});assert.ifError(x.error);assert.equal(x.status,0,x.stderr||x.stdout);return x.stdout}
let fullPath, subsetDir, mergedDir, subsetProof, expectedFull, originalHash, manifest, completeDir
const targetPaths=['alpha.mjs','beta.mjs']
const third=join(root,'third.mjs')
const script=`import {pathToFileURL} from 'node:url'\nexport function choose(value){return value==='yes'?'accepted':'rejected'}\nif(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){console.log(choose(process.argv[2]))}\n`

before(async()=>{
  for(const name of targetPaths)writeFileSync(join(root,name),script)
  writeFileSync(third,'export const twice = n => n * 2\n')
  writeFileSync(join(root,'unit.test.mjs'),`import {expect,test} from 'vitest'\nimport {choose as a} from './alpha.mjs'\nimport {choose as b} from './beta.mjs'\nimport {twice} from './third.mjs'\ntest('unit fixture',()=>{expect(a('yes')).toBe('accepted');expect(b('yes')).toBe('accepted');expect(twice(2)).toBe(4)})\n`)
  const unitDir=join(work,'unit');run([join(dir,'node_modules/vitest/vitest.mjs'),'run','unit.test.mjs','--coverage','--coverage.provider=v8','--coverage.include=alpha.mjs','--coverage.include=beta.mjs','--coverage.include=third.mjs','--coverage.reporter=json',`--coverage.reportsDirectory=${unitDir}`,'--maxWorkers=1'])
  // Deliberately negative synthetic non-target input to test exact preservation
  // and explicit disclosure; it is never evidence for real coverage.
  expectedFull=readJson(join(unitDir,'coverage-final.json'))
  expectedFull[third].s['0']=-1
  fullPath=join(work,'full.json');writeJson(fullPath,expectedFull);originalHash=hashFile(fullPath)
  subsetDir=join(work,'subset');subsetProof=prepareSubset(root,fullPath,subsetDir,targetPaths)
  const children=[]
  for(const name of targetPaths){
    const childDir=join(work,`raw-${name}`);mkdirSync(childDir)
    assert.equal(run([name,'no'],{...cleanEnv,NODE_V8_COVERAGE:childDir}).trim(),'rejected')
    const rawPath=join(childDir,readdirSync(childDir)[0]);children.push({path:rawPath,sha256:hashFile(rawPath)})
  }
  manifest={root,unit:{path:subsetProof.subsetPath,sha256:subsetProof.subsetSha256},sources:targetPaths.map(path=>({path,sha256:hashFile(join(root,path)),unit:true,child:'merge'})),children}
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
  assert.equal(proof.nonTargetFilesVerified,1);assert.equal(proof.gateEligible,false)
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
  const bad=structuredClone(expectedFull);bad[join(root,'alpha.mjs')].s['0']=-1
  const p=join(work,'bad-negative.json');writeJson(p,bad)
  assert.throws(()=>prepareSubset(root,p,join(work,'bad-negative-out'),targetPaths),/negative target/)
  assert.throws(()=>prepareSubset(root,fullPath,join(work,'bad-duplicate-out'),['alpha.mjs','alpha.mjs']),/exactly two/)
  assert.throws(()=>prepareSubset(root,fullPath,join(work,'bad-missing-out'),['alpha.mjs','missing.mjs']))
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
  const path=join(mergedDir,'coverage-final.json'),old=readFileSync(path),changed=readJson(path);changed[join(root,'alpha.mjs')].s['0']+=100
  writeFileSync(path,JSON.stringify(changed));try{await assert.rejects(recompose(fullPath,join(subsetDir,'subset-proof.json'),mergedDir,join(work,'tampered-merged')),/differs from independently replayed/)}finally{writeFileSync(path,old)}
  const proofPath=join(mergedDir,'merge-proof.json'),before=readFileSync(proofPath),bad=readJson(proofPath);bad.children[0].sha256='0'.repeat(64)
  writeFileSync(proofPath,JSON.stringify(bad));try{await assert.rejects(recompose(fullPath,join(subsetDir,'subset-proof.json'),mergedDir,join(work,'tampered-proof')),/differs from independently replayed/)}finally{writeFileSync(proofPath,before)}
})
test('rejects mutated canonical source and incompatible child manifest targets',async()=>{
  const p=join(root,'alpha.mjs'),old=readFileSync(p);writeFileSync(p,`${script}\n`)
  try{await assert.rejects(recompose(fullPath,join(subsetDir,'subset-proof.json'),mergedDir,join(work,'tampered-source')),/source SHA-256 mismatch/)}finally{writeFileSync(p,old)}
  const manifestPath=`${mergedDir}.manifest.json`,original=readFileSync(manifestPath),bad=structuredClone(manifest);bad.sources[0].child='ignore'
  writeFileSync(manifestPath,JSON.stringify(bad));try{await assert.rejects(recompose(fullPath,join(subsetDir,'subset-proof.json'),mergedDir,join(work,'wrong-targets')),/unexpected child target set/)}finally{writeFileSync(manifestPath,original)}
})
