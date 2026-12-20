import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { lstatSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { convert } from 'ast-v8-to-istanbul'
import { parseAstAsync } from 'vite'
import libCoverage from 'istanbul-lib-coverage'

const sourceNames=['anonymous-coverage.mjs','child-merge.mjs','eslint-config-alias.mjs','merge-actual-cli.mjs','prepare-cli-subset.mjs','recompose-cli-coverage.mjs','rule-recompose.mjs']
const referenceSha='f0f1c2da7144da8d78292627f0b3f18b00f0aa8e'
const digest=data=>createHash('sha256').update(data).digest('hex')
const read=path=>JSON.parse(readFileSync(path,'utf8'))
const git=(cwd,args)=>execFileSync('git',['-C',cwd,...args])
const [workspace,scratch,rawDirectory,previousDirectory,output]=process.argv.slice(2).map(path=>realpathSync(path))
const reportPath=join(previousDirectory,'coverage-final.json')
const reportBytes=readFileSync(reportPath)
assert.equal(digest(reportBytes),'307bc351ad13e6658b5ea9d2cbf12c2f7bded6bdc892bbbb3b60b72a2269af7b')
assert.equal(readFileSync(join(previousDirectory,'qualification-sha.txt'),'utf8').trim(),referenceSha)
const previous=JSON.parse(reportBytes.toString('utf8'))
const head=git(workspace,['rev-parse','HEAD']).toString('utf8').trim()
const sourceDir='tools/migration-harness/child-coverage-merge'
const proof={head,referenceSha,referenceReportSha256:digest(reportBytes),node:process.version,converter:'ast-v8-to-istanbul',decision:'diagnostic-only; no selection or promotion',raw:[],targets:[]}
const rawRecords=[]
const identities=new Set(),digests=new Set()
for (const name of readdirSync(rawDirectory).sort()){
  const match=/^coverage-([1-9]\d*)-([1-9]\d*)-(0|[1-9]\d*)\.json$/u.exec(name)
  assert.ok(match,`unexpected raw filename: ${name}`)
  const path=join(rawDirectory,name)
  assert.ok(lstatSync(path).isFile()&&realpathSync(path)===path)
  const bytes=readFileSync(path),hash=digest(bytes),identity=`${match[1]}:${match[3]}`
  assert.ok(!identities.has(identity)&&!digests.has(hash),'duplicate native capture identity')
  identities.add(identity);digests.add(hash)
  const value=JSON.parse(bytes.toString('utf8'))
  assert.ok(Array.isArray(value.result))
  rawRecords.push({name,hash,value})
  proof.raw.push({name,sha256:hash})
}
const maps=['statementMap','fnMap','branchMap']
const metricNames=['lines','statements','functions','branches']
const combined={}
for(const name of sourceNames){
  const relative=`${sourceDir}/${name}`,original=join(workspace,relative),actual=join(scratch,name),url=pathToFileURL(actual).href
  const bytes=readFileSync(actual),code=bytes.toString('utf8'),sourceSha256=digest(bytes)
  assert.equal(digest(readFileSync(original)),sourceSha256)
  assert.equal(digest(git(workspace,['show',`${head}:${relative}`])),sourceSha256)
  assert.equal(digest(git(workspace,['show',`${referenceSha}:${relative}`])),sourceSha256)
  assert.equal(realpathSync(actual),actual)
  const expected=Object.entries(previous).filter(([path])=>path.endsWith(`/${relative}`))
  assert.equal(expected.length,1,`reference coverage path not unique ${relative}`)
  const prior=expected[0][1]
  const observed=[]
  let accumulator
  for(const record of rawRecords){
    const scripts=record.value.result.filter(script=>script.url===url)
    assert.ok(scripts.length<=1,`duplicate source URL in native process ${name}`)
    if(!scripts.length)continue
    const script=scripts[0]
    assert.ok(!Object.hasOwn(record.value['source-map-cache']??{},url),'source map alias on exact native file')
    assert.ok(Array.isArray(script.functions)&&script.functions.length>0)
    for(const fn of script.functions){
      assert.ok(Array.isArray(fn.ranges)&&fn.ranges.length>0)
      for(const range of fn.ranges)assert.ok(Number.isSafeInteger(range.count)&&range.count>=0&&Number.isSafeInteger(range.startOffset)&&Number.isSafeInteger(range.endOffset)&&range.startOffset>=0&&range.endOffset<=code.length&&range.endOffset>range.startOffset)
    }
    const projection=await convert({ast:await parseAstAsync(code),code,coverage:script,wrapperLength:0})
    assert.equal(Object.keys(projection).length,1,`noncanonical native conversion output ${name}`)
    const native=Object.values(projection)[0]
    const counts=[...Object.values(native.s),...Object.values(native.f),...Object.values(native.b).flat()]
    assert.ok(counts.length&&counts.every(n=>Number.isSafeInteger(n)&&n>=0),`invalid native counters ${name}`)
    const exact=Object.fromEntries(maps.map(field=>[field,isDeepStrictEqual(native[field],prior[field])]))
    observed.push({raw:record.name,rawSha256:record.hash,scriptId:script.scriptId,mapExactAgainstPrior:exact})
    native.path=original
    if(!accumulator)accumulator=libCoverage.createCoverageMap({[original]:native})
    else {
      const existing=accumulator.fileCoverageFor(original).toJSON()
      for(const field of maps)assert.deepEqual(existing[field],native[field],'native maps are not identical between processes')
      accumulator.merge({[original]:native})
    }
  }
  const data=accumulator?.fileCoverageFor(original).toJSON()
  if(data){
    const summary=accumulator.fileCoverageFor(original).toSummary().toJSON()
    const exact=Object.fromEntries(maps.map(field=>[field,isDeepStrictEqual(data[field],prior[field])]))
    const complete=metricNames.every(metric=>summary[metric].total>0&&summary[metric].pct===100&&summary[metric].covered===summary[metric].total)
    proof.targets.push({relative,sourceSha256,observed,metricSummary:summary,mapExactAgainstPrior:exact,complete,eligibleForReview:complete&&Object.values(exact).every(Boolean)})
    combined[original]=data
  }else proof.targets.push({relative,sourceSha256,observed:[],complete:false,eligibleForReview:false,reason:'no exact native script recorded'})
}
writeFileSync(join(output,'native-diagnostic.json'),JSON.stringify(proof,null,2)+'\n',{flag:'wx'})
writeFileSync(join(output,'native-coverage-final.json'),JSON.stringify(combined,null,2)+'\n',{flag:'wx'})
console.log(JSON.stringify(proof.targets.map(({relative,metricSummary,mapExactAgainstPrior,complete,eligibleForReview,reason})=>({relative,metricSummary,mapExactAgainstPrior,complete,eligibleForReview,reason})),null,2))
