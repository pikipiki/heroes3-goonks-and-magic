import assert from 'node:assert/strict'
import { join, resolve } from 'node:path'
import { realpathSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import libCoverage from 'istanbul-lib-coverage'
import libReport from 'istanbul-lib-report'
import reports from 'istanbul-reports'
import { mergeChildCoverage } from './child-merge.mjs'
import { ensure,bytes,sha256,hashFile,readJson,record,exactKeys,hashValid,canonical,sourcePath,newDirectory,writeJson,validFile,emptyFile } from './prepare-cli-subset.mjs'

function bound(path,sha){canonical(path,'file');const input=bytes(path);ensure(hashValid(sha)&&sha256(input)===sha,'bound file SHA-256 mismatch');return JSON.parse(input.toString('utf8'))}
const metrics=['lines','statements','functions','branches']
function strictComplete(map,path){
  const s=libCoverage.createCoverageMap({[path]:structuredClone(map)}).fileCoverageFor(path).toSummary().toJSON()
  for(const m of metrics)ensure(s[m].total>0&&s[m].covered===s[m].total&&s[m].pct===100,`target incomplete or unmeasured: ${path} ${m}`)
  return s
}
export async function recompose(fullPath,subsetProofPath,mergedDir,dest){
  canonical(fullPath,'file');canonical(subsetProofPath,'file');canonical(mergedDir,'directory')
  const proofHash=hashFile(subsetProofPath),p=readJson(subsetProofPath)
  ensure(exactKeys(p,['version','root','fullPath','fullSha256','fullFileCount','subsetPath','subsetSha256','targets'])&&p.version===1&&p.fullPath===fullPath,'invalid subset proof binding')
  canonical(p.root,'directory')
  ensure(Array.isArray(p.targets)&&p.targets.length===2,'expected two target proof entries')
  const full=bound(fullPath,p.fullSha256),subset=bound(p.subsetPath,p.subsetSha256)
  ensure(record(full)&&record(subset)&&Object.keys(full).length===p.fullFileCount,'invalid original scope')
  const targets=new Set()
  for(const t of p.targets){
    ensure(exactKeys(t,['relativePath','path','sourceSha256'])&&sourcePath(p.root,t.relativePath)===t.path&&!targets.has(t.path),'invalid or duplicate target proof')
    boundSource(t.path,t.sourceSha256);targets.add(t.path)
    ensure(Object.hasOwn(full,t.path)&&Object.hasOwn(subset,t.path),'target missing')
    validFile(full[t.path],t.path);ensure(!emptyFile(full[t.path]),'empty target mapping')
    assert.deepEqual(subset[t.path],full[t.path],'subset is not original target coverage')
  }
  assert.deepEqual(Object.keys(subset).sort(),[...targets].sort(),'subset scope mismatch')
  const manifestPath=canonical(`${mergedDir}.manifest.json`,'file')
  const manifestHash=hashFile(manifestPath),manifest=readJson(manifestPath)
  ensure(manifest.root===p.root&&manifest.unit?.path===p.subsetPath&&manifest.unit?.sha256===p.subsetSha256,'child manifest not bound to exact original subset')
  ensure(Array.isArray(manifest.sources),'missing child manifest source set')
  assert.deepEqual(manifest.sources.filter(v=>v.child==='merge').map(v=>sourcePath(p.root,v.path)).sort(),[...targets].sort(),'unexpected child target set')
  for(const t of p.targets){const m=manifest.sources.find(v=>v.path===t.relativePath);ensure(m?.sha256===t.sourceSha256&&m.unit===true&&m.child==='merge','child source binding differs')}
  const mergedPath=canonical(join(mergedDir,'coverage-final.json'),'file'), childProofPath=canonical(join(mergedDir,'merge-proof.json'),'file')
  const mergedHash=hashFile(mergedPath),childProofHash=hashFile(childProofPath)
  const actualMerged=readJson(mergedPath),actualProof=readJson(childProofPath)
  // Re-run the reducer against actual bound evidence, rather than trusting a
  // declared result or an output summary that may have been modified.
  const replay=await mergeChildCoverage(manifest)
  assert.deepEqual(actualMerged,replay.coverage,'merged raw report differs from independently replayed child evidence')
  assert.deepEqual(actualProof,replay.proof,'claimed merge proof differs from independently replayed child evidence')
  assert.deepEqual(Object.keys(actualMerged).sort(),[...targets].sort(),'merged target scope differs')
  const targetSummary={}
  const result=structuredClone(full)
  for(const path of targets){
    validFile(actualMerged[path],path)
    for(const m of ['statementMap','fnMap','branchMap'])assert.deepEqual(actualMerged[path][m],full[path][m],'target map differs from original')
    targetSummary[path]=strictComplete(actualMerged[path],path)
    result[path]=structuredClone(actualMerged[path])
  }
  const negativeFiles=[],uninstrumentedFiles=[],incompleteFiles=[]
  for(const [path,data] of Object.entries(result)){
    if(!targets.has(path))assert.deepEqual(data,full[path],'unselected file report changed')
    const negative=validFile(data,path,{allowNegative:!targets.has(path)})
    if(negative.length)negativeFiles.push({path,negative})
    if(emptyFile(data))uninstrumentedFiles.push(path)
    // Counters <= 0 are actual missing or invalid; never reinterpret negatives
    // as hits even if the native Istanbul summary reports them as covered.
    if([...Object.values(data.s),...Object.values(data.f),...Object.values(data.b).flat()].some(n=>n<=0))incompleteFiles.push(path)
  }
  ensure(hashFile(fullPath)===p.fullSha256&&hashFile(subsetProofPath)===proofHash&&hashFile(p.subsetPath)===p.subsetSha256&&hashFile(manifestPath)===manifestHash&&hashFile(mergedPath)===mergedHash&&hashFile(childProofPath)===childProofHash,'input report changed during validation')
  for(const t of p.targets)boundSource(t.path,t.sourceSha256)
  newDirectory(dest)
  const map=libCoverage.createCoverageMap(structuredClone(result))
  const context=libReport.createContext({dir:dest,coverageMap:map})
  for(const name of ['json','json-summary','lcovonly'])reports.create(name).execute(context)
  const output=readJson(join(dest,'coverage-final.json'))
  assert.deepEqual(output,result,'Istanbul emission changed an original or qualified target object')
  assert.deepEqual(Object.keys(output).sort(),Object.keys(full).sort(),'full output scope changed')
  ensure(hashFile(fullPath)===p.fullSha256&&hashFile(subsetProofPath)===proofHash&&hashFile(p.subsetPath)===p.subsetSha256&&hashFile(manifestPath)===manifestHash&&hashFile(mergedPath)===mergedHash&&hashFile(childProofPath)===childProofHash,'source evidence changed during emission')
  for(const t of p.targets)boundSource(t.path,t.sourceSha256)
  for(const child of manifest.children){bound(child.path,child.sha256);if(child.copyMap)bound(child.copyMap.path,child.copyMap.sha256);for(const dep of child.ignoredDependencyFiles??[])boundSource(dep.path,dep.sha256)}
  const disclosure={
    gateEligible:false,
    reason:'This is a diagnostic recomposition; G0/G1 source scope, complete discovery and current independent gates remain required. Negative/empty unselected data are preserved, not certified.',
    allReportedCountersPositiveAndMapsNonempty:negativeFiles.length===0&&uninstrumentedFiles.length===0&&incompleteFiles.length===0,
    negativeFiles,uninstrumentedFiles,incompleteFiles,
    note:'Authentic Istanbul summary and LCOV may represent negative or zero-denominator data misleadingly. Never promote disclosed files from this result alone.'
  }
  writeJson(join(dest,'unqualified-files.json'),disclosure)
  const finalProof={version:1,fullPath,fullSha256:p.fullSha256,subsetProofSha256:proofHash,subsetSha256:p.subsetSha256,childManifestSha256:manifestHash,childMergeProofSha256:childProofHash,childMergedSha256:mergedHash,targets:p.targets,targetSummary,fullFileCount:p.fullFileCount,nonTargetFilesVerified:p.fullFileCount-targets.size,outputSha256:{'coverage-final.json':hashFile(join(dest,'coverage-final.json')),'coverage-summary.json':hashFile(join(dest,'coverage-summary.json')),'lcov.info':hashFile(join(dest,'lcov.info')),'unqualified-files.json':hashFile(join(dest,'unqualified-files.json'))},gateEligible:false}
  writeJson(join(dest,'recomposition-proof.json'),finalProof)
  return finalProof
}
function boundSource(path,sha){canonical(path,'file');ensure(hashValid(sha)&&hashFile(path)===sha,'target source SHA-256 mismatch')}
if(process.argv[1]&&pathToFileURL(realpathSync(process.argv[1])).href===import.meta.url){
  const [full,subsetProof,merged,dest,...rest]=process.argv.slice(2)
  ensure(full&&subsetProof&&merged&&dest&&rest.length===0,'usage: node recompose-cli-coverage.mjs FULL_JSON SUBSET_PROOF MERGED_TARGET_DIR NEW_FULL_DIR')
  console.log(JSON.stringify(await recompose(realpathSync(full),realpathSync(subsetProof),realpathSync(merged),resolve(dest)),null,2))
}
