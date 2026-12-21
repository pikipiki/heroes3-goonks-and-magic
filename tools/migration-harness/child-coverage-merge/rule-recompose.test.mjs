import assert from 'node:assert/strict'
import { mkdtempSync,mkdirSync,readFileSync,writeFileSync,readdirSync,realpathSync,copyFileSync } from 'node:fs'
import { join,dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {spawnSync,execFileSync} from 'node:child_process'
import {before,test} from 'node:test'
import {RULE_TARGETS,snapshotSources,bindReport,recomposeRules} from './rule-recompose.mjs'
import {prepareSubset,readJson,hashFile,writeJson,CLI_OLD_TARGETS,CLI_ALL_TARGETS,CLI_EXPANDED_TARGETS,CLI_BROWSER_TARGETS,CLI_BASELINE_TARGETS,CLI_GIT_TARGETS,validateCliTargets} from './prepare-cli-subset.mjs'
import {recompose} from './recompose-cli-coverage.mjs'
import {mergeChildCoverage,emitReports} from './child-merge.mjs'

const dir=realpathSync(fileURLToPath(new URL('.',import.meta.url)))
const work=mkdtempSync(join(dir,'fixture-'))
const root=join(work,'repo');mkdirSync(root)
const cleanEnv={...process.env};delete cleanEnv.NODE_V8_COVERAGE
const run=(args,env=cleanEnv)=>{const x=spawnSync(process.execPath,args,{cwd:root,env,encoding:'utf8'});assert.ifError(x.error);assert.equal(x.status,0,x.stderr||x.stdout);return x.stdout}
const git=args=>execFileSync('git',['-C',root,...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']})
const CLI_TARGETS=CLI_OLD_TARGETS
const noFunctionsPath='tests/quality/verify-coverage.mjs'
const noFunctionsSource=`if(process.argv[2]==='no'){console.log('rejected')}else{console.log('accepted')}\n`
const other='tests/quality/other.mjs'
const configPath='tests/quality/.storybook/main.mjs'
const auditedConfig=process.env.AUDITED_CONFIG
const ruleFunctions=RULE_TARGETS.filter(path=>!auditedConfig||path!==configPath)
const auditedImport=auditedConfig?`import config from './${configPath}'\n`:''
const auditedAssertion=auditedConfig?"expect(config.viteFinal({}).resolve.dedupe).toEqual(['react','react-dom']);":''
let sha,beforeGlobal,beforeRule,globalDirectory,ruleDirectory,finalDir,globalOriginal,isolatedOriginal,globalHash,ruleHash,allChildren,fullPath
const generic=`export function choose(value){return value==='yes'?'accepted':'rejected'}\n`
const cli=`import {pathToFileURL} from 'node:url'\n${generic}if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){console.log(choose(process.argv[2]))}\n`
const captureUnit=(testFile,includes,dir)=>run([join(work,'../node_modules/vitest/vitest.mjs'),'run',testFile,'--coverage','--coverage.provider=v8',...includes.map(path=>`--coverage.include=${path}`),'--coverage.reporter=json',`--coverage.reportsDirectory=${dir}`,'--maxWorkers=1'])
function writeSource(path,content){const full=join(root,path);mkdirSync(dirname(full),{recursive:true});writeFileSync(full,content)}

before(async()=>{
  // Scratch Git fixture only: paths exercise the fixed allowlist, contents are
  // original generic two-branch functions, not project/game code.
  for(const p of RULE_TARGETS) writeSource(p,auditedConfig&&p===configPath?readFileSync(auditedConfig,'utf8'):generic)
  if(auditedConfig)assert.equal(hashFile(join(root,configPath)),'2bfb6808ae1bad3eb371fbe544c59d4eb2961e36200cf1993bc9a61ac5c1beec')
  for(const p of CLI_BASELINE_TARGETS)writeSource(p,p===noFunctionsPath?noFunctionsSource:cli)
  writeSource(other,'export const twice = n => n * 2\n')
  const all=[...RULE_TARGETS,...CLI_BASELINE_TARGETS]
  const withFunctions=all.filter(p=>p!==noFunctionsPath&&(!auditedConfig||p!==configPath))
  writeSource('global.test.mjs',`import {expect,test} from 'vitest'\n${withFunctions.map((p,i)=>`import {choose as f${i}} from './${p}'`).join('\n')}\nimport './${noFunctionsPath}'\n${auditedImport}import {twice} from './${other}'\ntest('unit fixture',()=>{${withFunctions.map((p,i)=>`expect(f${i}('yes')).toBe('accepted');`).join('')}expect(twice(2)).toBe(4);${auditedAssertion}})\n`)
  writeSource('isolated.test.mjs',`import {expect,test} from 'vitest'\n${ruleFunctions.map((p,i)=>`import {choose as f${i}} from './${p}'`).join('\n')}\n${auditedImport}test('isolated rules',()=>{${ruleFunctions.map((p,i)=>`expect(f${i}('yes')).toBe('accepted');expect(f${i}('no')).toBe('rejected');`).join('')}${auditedAssertion}})\n`)
  git(['init','-q']);git(['add','.']);git(['-c','user.email=fixture@example.invalid','-c','user.name=Synthetic Fixture','commit','-qm','synthetic fixture']);sha=git(['rev-parse','HEAD']).trim()
  beforeGlobal=join(work,'global-before.json');snapshotSources(root,sha,beforeGlobal)
  const rawGlobal=join(work,'global-unit');captureUnit('global.test.mjs',[...all,other],rawGlobal)
  const full=readJson(join(rawGlobal,'coverage-final.json'))
  // Deliberately invalid synthetic inputs for testing disclosure/replacement;
  // no forged result is ever used as project evidence.
  full[join(root,RULE_TARGETS[0])].b['0'][0]=-1
  full[join(root,other)].s['0']=-1
  fullPath=join(work,'full-pre-cli.json');writeJson(fullPath,full)
  const subsetDir=join(work,'subset');const subset=prepareSubset(root,fullPath,subsetDir,CLI_TARGETS)
  const children=[]
  for(const name of CLI_BASELINE_TARGETS){const raw=join(work,`raw-${name.split('/').pop()}`);mkdirSync(raw);assert.equal(run([name,'no'],{...cleanEnv,NODE_V8_COVERAGE:raw}).trim(),'rejected');const path=join(raw,readdirSync(raw)[0]);children.push({path,sha256:hashFile(path)})}
  allChildren=children;const manifest={root,unit:{path:subset.subsetPath,sha256:subset.subsetSha256},sources:CLI_TARGETS.map(path=>({path,sha256:hashFile(join(root,path)),unit:true,child:'merge'})),children:children.slice(0,2)}
  const merged=join(work,'cli-merged');writeJson(`${merged}.manifest.json`,manifest);emitReports(await mergeChildCoverage(manifest),merged)
  globalDirectory=join(work,'global-cli-recomposed');await recompose(fullPath,join(subsetDir,'subset-proof.json'),merged,globalDirectory)
  writeFileSync(join(globalDirectory,'qualification-sha.txt'),`${sha}\n`)
  bindReport(root,beforeGlobal,join(globalDirectory,'coverage-final.json'),join(globalDirectory,'qualification-sha.txt'),join(globalDirectory,'source-binding.json'),join(globalDirectory,'recomposition-proof.json'))
  beforeRule=join(work,'rule-before.json');snapshotSources(root,sha,beforeRule)
  ruleDirectory=join(work,'isolated');captureUnit('isolated.test.mjs',RULE_TARGETS,ruleDirectory);writeFileSync(join(ruleDirectory,'qualification-sha.txt'),`${sha}\n`)
  bindReport(root,beforeRule,join(ruleDirectory,'coverage-final.json'),join(ruleDirectory,'qualification-sha.txt'),join(ruleDirectory,'source-binding.json'))
  globalOriginal=readJson(join(globalDirectory,'coverage-final.json'));isolatedOriginal=readJson(join(ruleDirectory,'coverage-final.json'))
  globalHash=hashFile(join(globalDirectory,'coverage-final.json'));ruleHash=hashFile(join(ruleDirectory,'coverage-final.json'))
})

test('replaces precisely nineteen actual isolated objects, preserves CLI and non-target negative, reports gate ineligible',()=>{
  finalDir=join(work,'rules-recomposed');const proof=recomposeRules(root,globalDirectory,ruleDirectory,finalDir)
  assert.equal(proof.sha,sha);assert.equal(proof.nonTargetFilesVerified,9);assert.equal(proof.gateEligible,false)
  const actual=readJson(join(finalDir,'coverage-final.json')),summary=readJson(join(finalDir,'coverage-summary.json'))
  for(const p of RULE_TARGETS){const path=join(root,p);assert.deepEqual(actual[path],isolatedOriginal[path]);for(const metric of ['lines','statements','functions','branches'])assert.equal(summary[path][metric].pct,100)}
  for(const p of [...CLI_BASELINE_TARGETS,other])assert.deepEqual(actual[join(root,p)],globalOriginal[join(root,p)])
  const disclose=readJson(join(finalDir,'unqualified-files.json'));assert.equal(disclose.replacedPriorNegative.length,1);assert.equal(disclose.replacedPriorNegative[0].path,join(root,RULE_TARGETS[0]));assert.equal(disclose.negativeFiles.length,1);assert.equal(disclose.negativeFiles[0].path,join(root,other));assert.equal(disclose.gateEligible,false)
  assert.equal(hashFile(join(globalDirectory,'coverage-final.json')),globalHash);assert.equal(hashFile(join(ruleDirectory,'coverage-final.json')),ruleHash)
})
function boundBadRule(name,change){const destination=join(work,name);mkdirSync(destination);const data=structuredClone(isolatedOriginal);change(data);writeJson(join(destination,'coverage-final.json'),data);writeFileSync(join(destination,'qualification-sha.txt'),`${sha}\n`);bindReport(root,beforeRule,join(destination,'coverage-final.json'),join(destination,'qualification-sha.txt'),join(destination,'source-binding.json'));return destination}
test('refuses incomplete or negative isolated rules with fresh hash binding',()=>{
  const neg=boundBadRule('negative',data=>{data[join(root,RULE_TARGETS[0])].b['0'][0]=-1})
  assert.throws(()=>recomposeRules(root,globalDirectory,neg,join(work,'negative-out')),/negative target/)
  const zero=boundBadRule('zero',data=>{data[join(root,RULE_TARGETS[0])].b['0'][0]=0})
  assert.throws(()=>recomposeRules(root,globalDirectory,zero,join(work,'zero-out')),/incomplete/)
})
test('refuses map drift and extra isolated coverage path despite valid raw hash',()=>{
  const incompatible=boundBadRule('incompatible',data=>{data[join(root,RULE_TARGETS[0])].statementMap['0'].start.line+=1})
  assert.throws(()=>recomposeRules(root,globalDirectory,incompatible,join(work,'map-out')),/isolated map differs/)
  const extra=boundBadRule('extra',data=>{data[join(root,other)]=globalOriginal[join(root,other)]})
  assert.throws(()=>recomposeRules(root,globalDirectory,extra,join(work,'extra-out')),/fixed nineteen targets/)
})
test('refuses changed raw report, qualification SHA and upstream CLI proof',()=>{
  const path=join(ruleDirectory,'coverage-final.json'),before=readFileSync(path);writeFileSync(path,JSON.stringify({...isolatedOriginal,unknown:{}}));try{assert.throws(()=>recomposeRules(root,globalDirectory,ruleDirectory,join(work,'tampered-raw')),/SHA-256 mismatch/)}finally{writeFileSync(path,before)}
  const qual=join(ruleDirectory,'qualification-sha.txt'),q=readFileSync(qual);writeFileSync(qual,`${'0'.repeat(40)}\n`);try{assert.throws(()=>recomposeRules(root,globalDirectory,ruleDirectory,join(work,'tampered-sha')),/qualification SHA mismatch/)}finally{writeFileSync(qual,q)}
  const upstream=join(globalDirectory,'recomposition-proof.json'),u=readFileSync(upstream);const altered=readJson(upstream);altered.targets=[];writeFileSync(upstream,JSON.stringify(altered));try{assert.throws(()=>recomposeRules(root,globalDirectory,ruleDirectory,join(work,'tampered-cli-proof')),/SHA-256 mismatch/)}finally{writeFileSync(upstream,u)}
})
test('refuses modified checkout source and output overwrite',()=>{
  const p=join(root,RULE_TARGETS[0]),old=readFileSync(p);writeFileSync(p,`${generic}\n`);try{assert.throws(()=>recomposeRules(root,globalDirectory,ruleDirectory,join(work,'source-out')),/committed bytes/)}finally{writeFileSync(p,old)}
  assert.throws(()=>recomposeRules(root,globalDirectory,ruleDirectory,finalDir),/exists/)
})

test('isolated rule recomposition accepts upstream exact union of four CLI modules including zero-function verify',async()=>{
  const subsetDir=join(work,'subset-four');const subset=prepareSubset(root,fullPath,subsetDir,CLI_ALL_TARGETS)
  const manifest={root,unit:{path:subset.subsetPath,sha256:subset.subsetSha256},sources:CLI_ALL_TARGETS.map(path=>({path,sha256:hashFile(join(root,path)),unit:true,child:'merge'})),children:allChildren.slice(0,4)}
  const merged=join(work,'cli-merged-four');writeJson(`${merged}.manifest.json`,manifest);emitReports(await mergeChildCoverage(manifest),merged)
  const global=join(work,'global-cli-four');const upstream=await recompose(fullPath,join(subsetDir,'subset-proof.json'),merged,global)
  assert.equal(upstream.targets.length,4);assert.equal(upstream.targetSummary[join(root,noFunctionsPath)].functions.total,0)
  writeFileSync(join(global,'qualification-sha.txt'),`${sha}\n`)
  bindReport(root,beforeGlobal,join(global,'coverage-final.json'),join(global,'qualification-sha.txt'),join(global,'source-binding.json'),join(global,'recomposition-proof.json'))
  const dest=join(work,'rule-four');const proof=recomposeRules(root,global,ruleDirectory,dest);assert.equal(proof.nonTargetFilesVerified,9)
  const output=readJson(join(dest,'coverage-final.json')),original=readJson(join(global,'coverage-final.json'))
  for(const p of [...CLI_BASELINE_TARGETS,other])assert.deepEqual(output[join(root,p)],original[join(root,p)])
})


test('expanded exact six CLI modules retain strict structural function exception and reject arbitrary sets',async()=>{
  assert.throws(()=>validateCliTargets(CLI_EXPANDED_TARGETS.slice(0,5)),/exact original pair or union/)
  assert.throws(()=>validateCliTargets([...CLI_ALL_TARGETS,CLI_EXPANDED_TARGETS[4],'tests/quality/unrelated.mjs']),/exact original pair or union/)
  const subsetDir=join(work,'subset-six');const subset=prepareSubset(root,fullPath,subsetDir,CLI_EXPANDED_TARGETS)
  const manifest={root,unit:{path:subset.subsetPath,sha256:subset.subsetSha256},sources:CLI_EXPANDED_TARGETS.map(path=>({path,sha256:hashFile(join(root,path)),unit:true,child:'merge'})),children:allChildren.slice(0,6)}
  const merged=join(work,'cli-merged-six');writeJson(`${merged}.manifest.json`,manifest);emitReports(await mergeChildCoverage(manifest),merged)
  const global=join(work,'global-cli-six');const upstream=await recompose(fullPath,join(subsetDir,'subset-proof.json'),merged,global)
  assert.equal(upstream.targets.length,6);assert.equal(upstream.targetSummary[join(root,noFunctionsPath)].functions.total,0)
  writeFileSync(join(global,'qualification-sha.txt'),`${sha}\n`)
  bindReport(root,beforeGlobal,join(global,'coverage-final.json'),join(global,'qualification-sha.txt'),join(global,'source-binding.json'),join(global,'recomposition-proof.json'))
  const dest=join(work,'rule-six');const proof=recomposeRules(root,global,ruleDirectory,dest);assert.equal(proof.nonTargetFilesVerified,9)
  const output=readJson(join(dest,'coverage-final.json')),original=readJson(join(global,'coverage-final.json'))
  for(const p of [...CLI_BASELINE_TARGETS,other])assert.deepEqual(output[join(root,p)],original[join(root,p)])
})


test('expanded exact seven CLI modules include retry wrapper and reject unrelated seventh paths',async()=>{
  assert.throws(()=>validateCliTargets([...CLI_EXPANDED_TARGETS,'tests/quality/unrelated.mjs']),/exact original pair or union/)
  const subsetDir=join(work,'subset-seven');const subset=prepareSubset(root,fullPath,subsetDir,CLI_BROWSER_TARGETS)
  const manifest={root,unit:{path:subset.subsetPath,sha256:subset.subsetSha256},sources:CLI_BROWSER_TARGETS.map(path=>({path,sha256:hashFile(join(root,path)),unit:true,child:'merge'})),children:allChildren.slice(0,7)}
  const merged=join(work,'cli-merged-seven');writeJson(`${merged}.manifest.json`,manifest);emitReports(await mergeChildCoverage(manifest),merged)
  const global=join(work,'global-cli-seven');const upstream=await recompose(fullPath,join(subsetDir,'subset-proof.json'),merged,global)
  assert.equal(upstream.targets.length,7);assert.equal(upstream.targetSummary[join(root,noFunctionsPath)].functions.total,0)
  writeFileSync(join(global,'qualification-sha.txt'),`${sha}\n`)
  bindReport(root,beforeGlobal,join(global,'coverage-final.json'),join(global,'qualification-sha.txt'),join(global,'source-binding.json'),join(global,'recomposition-proof.json'))
  const dest=join(work,'rule-seven');const proof=recomposeRules(root,global,ruleDirectory,dest);assert.equal(proof.nonTargetFilesVerified,9)
  const output=readJson(join(dest,'coverage-final.json')),original=readJson(join(global,'coverage-final.json'))
  for(const p of [...CLI_BASELINE_TARGETS,other])assert.deepEqual(output[join(root,p)],original[join(root,p)])
})

test('expanded exact eight CLI modules include baseline and reject an unrelated eighth path',async()=>{
  assert.throws(()=>validateCliTargets([...CLI_BROWSER_TARGETS,'tests/quality/unrelated.mjs']),/exact original pair or union/)
  const subsetDir=join(work,'subset-eight');const subset=prepareSubset(root,fullPath,subsetDir,CLI_BASELINE_TARGETS)
  const manifest={root,unit:{path:subset.subsetPath,sha256:subset.subsetSha256},sources:CLI_BASELINE_TARGETS.map(path=>({path,sha256:hashFile(join(root,path)),unit:true,child:'merge'})),children:allChildren}
  const merged=join(work,'cli-merged-eight');writeJson(`${merged}.manifest.json`,manifest);emitReports(await mergeChildCoverage(manifest),merged)
  const global=join(work,'global-cli-eight');const upstream=await recompose(fullPath,join(subsetDir,'subset-proof.json'),merged,global)
  assert.equal(upstream.targets.length,8);assert.equal(upstream.targetSummary[join(root,noFunctionsPath)].functions.total,0)
  writeFileSync(join(global,'qualification-sha.txt'),`${sha}\n`)
  bindReport(root,beforeGlobal,join(global,'coverage-final.json'),join(global,'qualification-sha.txt'),join(global,'source-binding.json'),join(global,'recomposition-proof.json'))
  const dest=join(work,'rule-eight');const proof=recomposeRules(root,global,ruleDirectory,dest);assert.equal(proof.nonTargetFilesVerified,9)
  const output=readJson(join(dest,'coverage-final.json')),original=readJson(join(global,'coverage-final.json'))
  for(const p of [...CLI_BASELINE_TARGETS,other])assert.deepEqual(output[join(root,p)],original[join(root,p)])
})

if(!auditedConfig)test('Storybook synthetic branchful source cannot claim an empty branch map',()=>{
  const short=boundBadRule('storybook-unaudited',data=>{const d=data[join(root,'tests/quality/.storybook/main.mjs')];d.b={};d.branchMap={}})
  assert.throws(()=>recomposeRules(root,globalDirectory,short,join(work,'storybook-unaudited-out')),/isolated map differs/)
})

test('nine-target extension is exact and rejects substitution',()=>{
  validateCliTargets(CLI_GIT_TARGETS)
  assert.throws(()=>validateCliTargets([...CLI_BASELINE_TARGETS,'tests/quality/unrelated.mjs']),/exact original pair or union/)
})

// Appended to the exact generic rule fixture only, inside a credential-free
// scratch checkout. Use its already-authenticated synthetic repository/reports.
const invokeGenericCli = (moduleName, args) => {
  const result = spawnSync(process.execPath, [join(dir, moduleName), ...args], {
    cwd: root, env: process.env, encoding: 'utf8', timeout: 30000,
  })
  assert.ifError(result.error)
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.stderr, '')
  return JSON.parse(result.stdout)
}

test('valid CLI snapshot returns exact committed source binding', () => {
  const destination = join(work, 'cli-snapshot.json')
  const result = invokeGenericCli('rule-recompose.mjs', ['snapshot', root, sha, destination])
  assert.deepEqual(result, readJson(destination))
  assert.deepEqual(result, readJson(beforeRule))
})

test('valid CLI bind returns exact isolated report binding', () => {
  const destination = join(work, 'cli-bound-isolated')
  mkdirSync(destination)
  for (const name of ['coverage-final.json', 'qualification-sha.txt']) {
    copyFileSync(join(ruleDirectory, name), join(destination, name))
  }
  const result = invokeGenericCli('rule-recompose.mjs', ['bind', root, beforeRule,
    join(destination, 'coverage-final.json'), join(destination, 'qualification-sha.txt'),
    join(destination, 'source-binding.json')])
  assert.deepEqual(result, readJson(join(destination, 'source-binding.json')))
  assert.deepEqual(result, readJson(join(ruleDirectory, 'source-binding.json')))
})

test('valid CLI rule recompose preserves exact prior objects', () => {
  const destination = join(work, 'cli-rule-recomposed')
  const result = invokeGenericCli('rule-recompose.mjs', ['recompose', root, globalDirectory,
    ruleDirectory, destination])
  assert.deepEqual(result, readJson(join(destination, 'rule-recomposition-proof.json')))
  assert.equal(result.gateEligible, false)
  assert.deepEqual(readJson(join(destination, 'coverage-final.json')),
    readJson(join(finalDir, 'coverage-final.json')))
})

test('valid CLI global recomposition preserves exact previous report', () => {
  const destination = join(work, 'cli-global-recomposed')
  const result = invokeGenericCli('recompose-cli-coverage.mjs', [fullPath, join(work, 'subset', 'subset-proof.json'),
    join(work, 'cli-merged'), destination])
  assert.deepEqual(result, readJson(join(destination, 'recomposition-proof.json')))
  assert.equal(result.gateEligible, false)
  assert.deepEqual(readJson(join(destination, 'coverage-final.json')), globalOriginal)
})

// Uses exact existing synthetic global CLI output; independently verifies the
// complete six-argument bind path without touching product files.
test('valid CLI bind authenticates upstream global proof', () => {
  const destination = join(work, 'cli-bound-global')
  mkdirSync(destination)
  for (const name of ['coverage-final.json', 'coverage-summary.json', 'lcov.info',
    'unqualified-files.json', 'qualification-sha.txt', 'recomposition-proof.json']) {
    copyFileSync(join(globalDirectory, name), join(destination, name))
  }
  const result = invokeGenericCli('rule-recompose.mjs', ['bind', root, beforeGlobal,
    join(destination, 'coverage-final.json'), join(destination, 'qualification-sha.txt'),
    join(destination, 'source-binding.json'), join(destination, 'recomposition-proof.json')])
  assert.deepEqual(result, readJson(join(destination, 'source-binding.json')))
  assert.deepEqual(result, readJson(join(globalDirectory, 'source-binding.json')))
})

// Empty non-target coverage is a deliberately incomplete synthetic input,
// not evidence of real source coverage. Both reducers must retain and disclose it.
test('empty non-target coverage stays disclosed in both recompositions', async () => {
  const full = readJson(fullPath)
  const path = join(root, other)
  const empty = { ...full[path], statementMap: {}, fnMap: {}, branchMap: {}, s: {}, f: {}, b: {} }
  full[path] = empty
  const report = join(work, 'disclosure-full.json')
  writeJson(report, full)
  const subsetDir = join(work, 'disclosure-subset')
  const subset = prepareSubset(root, report, subsetDir, CLI_TARGETS)
  const manifest = { root, unit: { path: subset.subsetPath, sha256: subset.subsetSha256 },
    sources: CLI_TARGETS.map(path => ({ path, sha256: hashFile(join(root, path)), unit: true, child: 'merge' })),
    children: allChildren.slice(0, 2) }
  const merged = join(work, 'disclosure-merged')
  writeJson(`${merged}.manifest.json`, manifest)
  emitReports(await mergeChildCoverage(manifest), merged)
  const global = join(work, 'disclosure-global')
  const proof = await recompose(report, join(subsetDir, 'subset-proof.json'), merged, global)
  assert.equal(proof.gateEligible, false)
  assert.deepEqual(readJson(join(global, 'coverage-final.json'))[path], empty)
  const disclosure = readJson(join(global, 'unqualified-files.json'))
  assert.ok(disclosure.uninstrumentedFiles.includes(path))
  assert.equal(disclosure.gateEligible, false)
  writeFileSync(join(global, 'qualification-sha.txt'), `${sha}\n`)
  bindReport(root, beforeGlobal, join(global, 'coverage-final.json'), join(global, 'qualification-sha.txt'),
    join(global, 'source-binding.json'), join(global, 'recomposition-proof.json'))
  const dest = join(work, 'disclosure-rules')
  const result = recomposeRules(root, global, ruleDirectory, dest)
  assert.equal(result.gateEligible, false)
  assert.deepEqual(readJson(join(dest, 'coverage-final.json'))[path], empty)
  const ruleDisclosure = readJson(join(dest, 'unqualified-files.json'))
  assert.ok(ruleDisclosure.uninstrumentedFiles.includes(path))
  assert.equal(ruleDisclosure.gateEligible, false)
})

if(auditedConfig){
  test('audited config accepts native empty branches',()=>{
    const path=join(root,configPath);const map=isolatedOriginal[path];assert.deepEqual(map.b,{});assert.deepEqual(map.branchMap,{});
    const proof=recomposeRules(root,globalDirectory,ruleDirectory,join(work,'confirmed-config'));assert.equal(proof.qualified[path].branches.total,0);assert.equal(proof.qualified[path].branches.pct,100);assert.equal(proof.gateEligible,false);
  })
  test('audited config rejects foreign branch maps',()=>{
    const path=join(root,configPath);const altered=boundBadRule('foreign-branches',data=>{const foreign=data[join(root,RULE_TARGETS[0])];assert.ok(Object.keys(foreign.branchMap).length);data[path].b=structuredClone(foreign.b);data[path].branchMap=structuredClone(foreign.branchMap)});
    assert.throws(()=>recomposeRules(root,globalDirectory,altered,join(work,'reject-foreign-branches')),/isolated map differs/);
  })
}
test('invalid CLI mode reports usage without touching existing evidence',()=>{
  const expected=hashFile(join(globalDirectory,'coverage-final.json'));
  const run=spawnSync(process.execPath,[join(dir,'rule-recompose.mjs'),'unknown-mode'],{cwd:root,env:process.env,encoding:'utf8',timeout:30000});
  assert.ifError(run.error);assert.notEqual(run.status,0);assert.equal(run.stdout,'');assert.match(run.stderr,/usage: rule-recompose\.mjs snapshot ROOT SHA OUT/);assert.equal(hashFile(join(globalDirectory,'coverage-final.json')),expected);
})
