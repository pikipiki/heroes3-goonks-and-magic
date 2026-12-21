import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { realpathSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import libCoverage from 'istanbul-lib-coverage'
import libReport from 'istanbul-lib-report'
import reports from 'istanbul-reports'
import { ensure,bytes,sha256,hashFile,readJson,record,exactKeys,hashValid,canonical,sourcePath,newDirectory,writeJson,validFile,emptyFile,validateCliTargets,strictCliComplete } from './prepare-cli-subset.mjs'

export const RULE_TARGETS=Object.freeze([
  'tests/quality/dom-visibility.mjs',
  'tests/quality/no-hidden-native-markup.mjs',
  'tests/quality/no-hidden-native-template.mjs',
  'tests/quality/no-hidden-native-ui.mjs',
  'tests/quality/no-hidden-react-ui.mjs',
  'tests/quality/restrict-identifier.mjs',
  'tests/quality/test-interaction-policy.mjs',
  'tests/quality/visual/report.mjs',
  'tests/quality/visual/tooling-graph.mjs',
  'work/browser-tests/stable-capture.mjs',
  'tests/quality/visual/workspace.mjs',
  'tests/quality/.storybook/main.mjs',
  'tests/quality/visual/duplicates.mjs',
  'tests/quality/visual/matrix-plan.mjs',
  'tests/quality/visual/inspect.mjs',
  'tests/quality/visual/ci-impact.mjs',
  'tools/migration-harness/child-coverage-merge/anonymous-coverage.mjs',
  'tools/migration-harness/child-coverage-merge/eslint-config-alias.mjs',
  'tests/quality/visual/planner.mjs',
])
const metrics=['lines','statements','functions','branches']
const git=(root,args)=>execFileSync('git',['-C',root,...args],{maxBuffer:1024*1024})
const validCommit=sha=>typeof sha==='string'&&/^[a-f0-9]{40}$/u.test(sha)
function qualification(path){canonical(path,'file');const raw=bytes(path);const sha=raw.toString('utf8').trim();ensure(validCommit(sha),'invalid qualification SHA');return {sha,hash:sha256(raw)}}
function boundJson(path,hash){canonical(path,'file');const input=bytes(path);ensure(hashValid(hash)&&sha256(input)===hash,'bound input SHA-256 mismatch');return JSON.parse(input.toString('utf8'))}

function committedSources(root,sha){
  canonical(root,'directory');ensure(validCommit(sha)&&git(root,['rev-parse','HEAD']).toString('utf8').trim()===sha,'checkout HEAD does not equal qualification commit')
  return RULE_TARGETS.map(relativePath=>{
    const path=sourcePath(root,relativePath),sha256Value=hashFile(path)
    ensure(sha256(git(root,['show',`${sha}:${relativePath}`]))===sha256Value,`target source differs from committed bytes: ${relativePath}`)
    return {relativePath,sha256:sha256Value}
  })
}
function validateSnapshot(root,snapshot){
  ensure(exactKeys(snapshot,['version','sha','sources'])&&snapshot.version===1&&validCommit(snapshot.sha)&&Array.isArray(snapshot.sources),'invalid source snapshot')
  assert.deepEqual(snapshot.sources,committedSources(root,snapshot.sha),'target source snapshot differs from checkout bytes')
}

/** Capture committed exact source hashes before running coverage. */
export function snapshotSources(root,sha,out){
  canonical(dirname(out),'directory');const snapshot={version:1,sha,sources:committedSources(root,sha)}
  writeJson(out,snapshot);return snapshot
}

function validateUpstream(root,sha,directory,upstream,report,reportSha256){
  ensure(exactKeys(upstream,['version','fullPath','fullSha256','subsetProofSha256','subsetSha256','childManifestSha256','childMergeProofSha256','childMergedSha256','targets','targetSummary','fullFileCount','nonTargetFilesVerified','outputSha256','gateEligible'])&&upstream.version===1&&upstream.gateEligible===false,'invalid upstream CLI recomposition proof structure')
  for(const name of ['fullSha256','subsetProofSha256','subsetSha256','childManifestSha256','childMergeProofSha256','childMergedSha256'])ensure(hashValid(upstream[name]),'invalid upstream proof hash')
  ensure(upstream.fullFileCount===Object.keys(report).length&&Array.isArray(upstream.targets)&&upstream.nonTargetFilesVerified===upstream.fullFileCount-upstream.targets.length,'invalid upstream coverage scope');validateCliTargets(upstream.targets.map(t=>t?.relativePath))
  ensure(exactKeys(upstream.outputSha256,['coverage-final.json','coverage-summary.json','lcov.info','unqualified-files.json'])&&upstream.outputSha256['coverage-final.json']===reportSha256,'upstream CLI proof not bound to global report')
  for(const [name,hash] of Object.entries(upstream.outputSha256)){const path=canonical(join(directory,name),'file');ensure(hashValid(hash)&&hashFile(path)===hash,'upstream output hash mismatch')}
  const targets=new Set()
  for(const t of upstream.targets){
    ensure(exactKeys(t,['relativePath','path','sourceSha256'])&&sourcePath(root,t.relativePath)===t.path&&!targets.has(t.path)&&!RULE_TARGETS.includes(t.relativePath),'invalid upstream CLI target')
    ensure(hashValid(t.sourceSha256)&&hashFile(t.path)===t.sourceSha256&&sha256(git(root,['show',`${sha}:${t.relativePath}`]))===t.sourceSha256,'upstream CLI target source differs')
    ensure(Object.hasOwn(report,t.path),'upstream CLI target missing');targets.add(t.path)
    assert.deepEqual(strictCliComplete(root,t.relativePath,t.path,report[t.path]),upstream.targetSummary[t.path],'upstream CLI target not complete as claimed')
  }
  assert.deepEqual(Object.keys(upstream.targetSummary).sort(),[...targets].sort(),'upstream CLI target summary scope differs')
}

/** Bind actual coverage output and qualification SHA to unchanged sources after run. */
export function bindReport(root,before,reportPath,qualificationPath,out,upstreamProofPath=null){
  canonical(before,'file');canonical(reportPath,'file');canonical(qualificationPath,'file')
  canonical(dirname(out),'directory');const directory=dirname(out)
  ensure(reportPath===join(directory,'coverage-final.json')&&qualificationPath===join(directory,'qualification-sha.txt')&&out===join(directory,'source-binding.json'),'report artifacts must be in same output directory with exact names')
  const beforeBytes=bytes(before), beforeHash=sha256(beforeBytes), snapshot=JSON.parse(beforeBytes.toString('utf8'));validateSnapshot(root,snapshot)
  const qual=qualification(qualificationPath);ensure(qual.sha===snapshot.sha,'qualification SHA differs from before-run snapshot')
  const raw=bytes(reportPath),reportSha256=sha256(raw),report=JSON.parse(raw.toString('utf8'));ensure(record(report),'invalid raw coverage report')
  for(const source of snapshot.sources)ensure(Object.hasOwn(report,sourcePath(root,source.relativePath)),'missing bound target source in raw report')
  let upstreamProofSha256=null
  if(upstreamProofPath!==null){
    ensure(upstreamProofPath===join(directory,'recomposition-proof.json'),'unexpected upstream proof path')
    canonical(upstreamProofPath,'file');const upstream=readJson(upstreamProofPath);validateUpstream(root,snapshot.sha,directory,upstream,report,reportSha256);upstreamProofSha256=hashFile(upstreamProofPath)
  }
  validateSnapshot(root,snapshot);ensure(hashFile(reportPath)===reportSha256&&hashFile(qualificationPath)===qual.hash&&hashFile(before)===beforeHash,'report or before-run snapshot changed during binding')
  const artifactSnapshot=join(directory,'source-snapshot.json');writeFileSync(artifactSnapshot,beforeBytes,{flag:'wx'})
  const binding={version:1,sha:snapshot.sha,sources:snapshot.sources,snapshotSha256:beforeHash,reportSha256,qualificationSha256:qual.hash,upstreamProofSha256}
  writeJson(out,binding);return binding
}

function readBoundReport(root,directory,{global=false}={}){
  canonical(directory,'directory')
  const bindingPath=canonical(join(directory,'source-binding.json'),'file'), bindingHash=hashFile(bindingPath), binding=readJson(bindingPath)
  ensure(exactKeys(binding,['version','sha','sources','snapshotSha256','reportSha256','qualificationSha256','upstreamProofSha256'])&&binding.version===1&&validCommit(binding.sha),'invalid source binding')
  const snapshotPath=canonical(join(directory,'source-snapshot.json'),'file'),snapshot=boundJson(snapshotPath,binding.snapshotSha256)
  validateSnapshot(root,snapshot);ensure(snapshot.sha===binding.sha,'source snapshot and binding commits differ');assert.deepEqual(snapshot.sources,binding.sources,'source binding differs from before-run source snapshot')
  const shaPath=canonical(join(directory,'qualification-sha.txt'),'file'),qual=qualification(shaPath);ensure(qual.sha===binding.sha&&qual.hash===binding.qualificationSha256,'report qualification SHA mismatch')
  const reportPath=canonical(join(directory,'coverage-final.json'),'file'),report=boundJson(reportPath,binding.reportSha256);ensure(record(report),'invalid report object')
  let upstreamPath=null
  if(global){
    upstreamPath=canonical(join(directory,'recomposition-proof.json'),'file');const upstream=boundJson(upstreamPath,binding.upstreamProofSha256)
    validateUpstream(root,binding.sha,directory,upstream,report,binding.reportSha256)
  } else ensure(binding.upstreamProofSha256===null,'isolated rules report unexpectedly claims upstream proof')
  return {bindingPath,bindingHash,binding,snapshotPath,shaPath,reportPath,report,upstreamPath}
}
function recheck(root,input){
  validateSnapshot(root,readJson(input.snapshotPath));ensure(hashFile(input.bindingPath)===input.bindingHash&&hashFile(input.snapshotPath)===input.binding.snapshotSha256&&hashFile(input.shaPath)===input.binding.qualificationSha256&&hashFile(input.reportPath)===input.binding.reportSha256,'bound rule evidence changed')
  if(input.upstreamPath){ensure(hashFile(input.upstreamPath)===input.binding.upstreamProofSha256,'upstream CLI proof changed');validateUpstream(root,input.binding.sha,dirname(input.upstreamPath),readJson(input.upstreamPath),input.report,input.binding.reportSha256)}
}
function targetComplete(root,data,path){
  validFile(data,path);ensure(!emptyFile(data),'empty rule map cannot be qualified')
  const summary=libCoverage.createCoverageMap({[path]:structuredClone(data)}).fileCoverageFor(path).toSummary().toJSON()
  for(const metric of metrics){
    const item=summary[metric]
    // The audited Storybook main config has no decision syntax. Empty branch
    // metrics are permitted only on these exact committed bytes, not any other source.
    if(metric==='branches'&&item.total===0&&path===join(root,'tests/quality/.storybook/main.mjs')){
      ensure(hashFile(path)==='2bfb6808ae1bad3eb371fbe544c59d4eb2961e36200cf1993bc9a61ac5c1beec'&&item.covered===0&&item.pct===100&&Object.keys(data.branchMap).length===0&&Object.keys(data.b).length===0,'Storybook zero branches must be structural on audited bytes')
    }else ensure(item.total>0&&item.covered===item.total&&item.pct===100,`isolated rule coverage incomplete or unmeasured: ${path} ${metric}`)
  }
  return summary
}

/** Replace precisely the fixed full isolated rule and reporting objects, never sum/clamp counts. */
export function recomposeRules(root,globalDirectory,ruleDirectory,destination){
  canonical(root,'directory')
  const global=readBoundReport(root,globalDirectory,{global:true}),isolated=readBoundReport(root,ruleDirectory)
  ensure(global.binding.sha===isolated.binding.sha,'raw reports are from different qualification commits');assert.deepEqual(global.binding.sources,isolated.binding.sources,'raw reports bind different target bytes')
  const paths=RULE_TARGETS.map(v=>sourcePath(root,v));const targets=new Set(paths)
  assert.deepEqual(Object.keys(isolated.report).sort(),[...targets].sort(),'isolated report scope must equal the fixed nineteen targets')
  const result=structuredClone(global.report),qualified={},replacedPriorNegative=[]
  for(const path of paths){
    ensure(Object.hasOwn(global.report,path),'rule target missing from global report')
    const prior=validFile(global.report[path],path,{allowNegative:true}),replacement=isolated.report[path]
    validFile(replacement,path)
    for(const field of ['statementMap','fnMap','branchMap'])assert.deepEqual(replacement[field],global.report[path][field],'isolated map differs from global rule map')
    qualified[path]=targetComplete(root,replacement,path)
    if(prior.length)replacedPriorNegative.push({path,negative:prior})
    result[path]=structuredClone(replacement)
  }
  const negativeFiles=[],uninstrumentedFiles=[],incompleteFiles=[]
  for(const [path,data] of Object.entries(result)){
    if(!targets.has(path))assert.deepEqual(data,global.report[path],'unselected file report changed')
    else assert.deepEqual(data,isolated.report[path],'rule object was not replaced exactly')
    const negative=validFile(data,path,{allowNegative:!targets.has(path)})
    if(negative.length)negativeFiles.push({path,negative})
    if(emptyFile(data))uninstrumentedFiles.push(path)
    if([...Object.values(data.s),...Object.values(data.f),...Object.values(data.b).flat()].some(n=>n<=0))incompleteFiles.push(path)
  }
  recheck(root,global);recheck(root,isolated)
  newDirectory(destination)
  const map=libCoverage.createCoverageMap(structuredClone(result)),context=libReport.createContext({dir:destination,coverageMap:map})
  for(const name of ['json','json-summary','lcovonly'])reports.create(name).execute(context)
  const output=readJson(join(destination,'coverage-final.json'))
  assert.deepEqual(output,result,'Istanbul emission changed an original or replacement object')
  assert.deepEqual(Object.keys(output).sort(),Object.keys(global.report).sort(),'full coverage scope changed')
  for(const path of paths)assert.deepEqual(output[path],isolated.report[path],'emitted target not exactly isolated coverage')
  recheck(root,global);recheck(root,isolated)
  const disclosure={gateEligible:false,reason:'Diagnostic rule recomposition only; G0/G1 source scope, complete discovery and independent gates still required.',replacedPriorNegative,negativeFiles,uninstrumentedFiles,incompleteFiles,note:'All other rule/file objects retained exactly, including invalid negative counters and empty maps. Native Istanbul summary and LCOV may misrepresent these; do not promote disclosed files.'}
  writeJson(join(destination,'unqualified-files.json'),disclosure)
  writeFileSync(join(destination,'qualification-sha.txt'),bytes(global.shaPath),{flag:'wx'})
  const proof={version:1,sha:global.binding.sha,sources:global.binding.sources,global:{bindingSha256:global.bindingHash,reportSha256:global.binding.reportSha256,qualificationSha256:global.binding.qualificationSha256,snapshotSha256:global.binding.snapshotSha256,cliProofSha256:global.binding.upstreamProofSha256},isolated:{bindingSha256:isolated.bindingHash,reportSha256:isolated.binding.reportSha256,qualificationSha256:isolated.binding.qualificationSha256,snapshotSha256:isolated.binding.snapshotSha256},qualified,replacedPriorNegative,nonTargetFilesVerified:Object.keys(global.report).length-targets.size,outputSha256:Object.fromEntries(['coverage-final.json','coverage-summary.json','lcov.info','unqualified-files.json','qualification-sha.txt'].map(name=>[name,hashFile(join(destination,name))])),gateEligible:false}
  writeJson(join(destination,'rule-recomposition-proof.json'),proof)
  return proof
}

if(process.argv[1]&&pathToFileURL(realpathSync(process.argv[1])).href===import.meta.url){
  const [mode,...args]=process.argv.slice(2)
  let result
  if(mode==='snapshot'&&args.length===3)result=snapshotSources(realpathSync(args[0]),args[1],resolve(args[2]))
  else if(mode==='bind'&&(args.length===5||args.length===6))result=bindReport(realpathSync(args[0]),realpathSync(args[1]),realpathSync(args[2]),realpathSync(args[3]),resolve(args[4]),args[5]?realpathSync(args[5]):null)
  else if(mode==='recompose'&&args.length===4)result=recomposeRules(realpathSync(args[0]),realpathSync(args[1]),realpathSync(args[2]),resolve(args[3]))
  else throw new Error('usage: rule-recompose.mjs snapshot ROOT SHA OUT | bind ROOT BEFORE RAW_JSON QUAL_SHA_TXT BINDING_JSON [UPSTREAM_PROOF] | recompose ROOT GLOBAL_DIR ISOLATED_DIR NEW_OUT')
  console.log(JSON.stringify(result,null,2))
}
