import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseAst } from 'vitest/node'
import libCoverage from 'istanbul-lib-coverage'

export const ensure=(condition,message)=>{if(!condition)throw new Error(message)}
export const sha256=value=>createHash('sha256').update(value).digest('hex')
export const bytes=path=>readFileSync(path)
export const hashFile=path=>sha256(bytes(path))
export const readJson=path=>JSON.parse(bytes(path).toString('utf8'))
export const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)
export const exactKeys=(value,keys)=>record(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k))
export const hashValid=value=>typeof value==='string'&&/^[a-f0-9]{64}$/u.test(value)
export function canonical(path,type) {
  ensure(typeof path==='string'&&isAbsolute(path)&&resolve(path)===path&&realpathSync(path)===path,'path must be canonical, no symlinks or traversal')
  ensure(type==='file'?lstatSync(path).isFile():lstatSync(path).isDirectory(),`expected ${type}`)
  return path
}
export function sourcePath(root,path){
  ensure(typeof path==='string'&&!isAbsolute(path)&&!path.includes('\\')&&path.normalize('NFC')===path&&path.split('/').every(p=>p&&p!=='.'&&p!=='..'),'invalid source path')
  const full=canonical(join(root,...path.split('/')),'file'), local=relative(root,full)
  ensure(local!==''&&local!=='..'&&!local.startsWith(`..${sep}`)&&!isAbsolute(local),'source escaped root')
  return full
}
export function newDirectory(path){
  ensure(typeof path==='string'&&isAbsolute(path)&&resolve(path)===path,'invalid output path')
  canonical(dirname(path),'directory');ensure(!existsSync(path),'output directory exists');mkdirSync(path)
}
export function writeJson(path,value){writeFileSync(path,JSON.stringify(value,null,2)+'\n',{flag:'wx'})}
export function validFile(data,path,{allowNegative=false}={}){
  ensure(record(data)&&data.path===path,'invalid file coverage path')
  const negative=[]
  for(const [metric,map] of [['s','statementMap'],['f','fnMap'],['b','branchMap']]){
    ensure(record(data[metric])&&record(data[map]),'invalid map/counter object')
    const keys=Object.keys(data[map]).sort();ensure(keys.every(x=>/^(0|[1-9][0-9]*)$/u.test(x)),'invalid map ids')
    assert.deepEqual(Object.keys(data[metric]).sort(),keys,'counter/map keys mismatch')
    for(const id of keys){
      ensure(record(data[map][id]),'invalid coverage map entry')
      const count=data[metric][id]
      if(metric==='b')ensure(Array.isArray(count)&&Array.isArray(data[map][id].locations)&&count.length>0&&count.length===data[map][id].locations.length,'invalid branch vector')
      else ensure(typeof count==='number','invalid counter')
      const counts=metric==='b'?count:[count]
      for(const [arm,n] of counts.entries()){
        ensure(Number.isSafeInteger(n),'noninteger/overflow coverage counter')
        if(n<0){ensure(allowNegative,`negative target coverage counter: ${path}`);negative.push(metric==='b'?{metric,id,arm,count:n}:{metric,id,count:n})}
      }
    }
  }
  return negative
}
export const emptyFile=data=>['statementMap','fnMap','branchMap'].every(name=>Object.keys(data[name]).length===0)

export const CLI_OLD_TARGETS=Object.freeze(['tests/quality/check-format.mjs','tests/quality/coverage-inventory.mjs'])
export const CLI_NEW_TARGETS=Object.freeze(['tools/migration-harness/import-guard-cli.mjs','tests/quality/verify-coverage.mjs'])
export const CLI_ALL_TARGETS=Object.freeze([...CLI_OLD_TARGETS,...CLI_NEW_TARGETS])
export const CLI_EXPANDED_TARGETS=Object.freeze([...CLI_ALL_TARGETS,'tests/quality/check-dom-css.mjs','tests/quality/check-staged-lint.mjs'])
export const CLI_BROWSER_TARGETS=Object.freeze([...CLI_EXPANDED_TARGETS,'work/browser-tests/retry-browser-crash.mjs'])
export const CLI_BASELINE_TARGETS=Object.freeze([...CLI_BROWSER_TARGETS,'tests/quality/baseline.mjs'])
export const CLI_GIT_TARGETS=Object.freeze([...CLI_BASELINE_TARGETS,'tests/quality/git-quality.mjs'])
export function validateCliTargets(paths){
  ensure(Array.isArray(paths)&&new Set(paths).size===paths.length&&paths.every(v=>typeof v==='string'),'invalid or duplicate CLI target set')
  const allowed=paths.length===2?CLI_OLD_TARGETS:paths.length===4?CLI_ALL_TARGETS:paths.length===6?CLI_EXPANDED_TARGETS:paths.length===7?CLI_BROWSER_TARGETS:paths.length===8?CLI_BASELINE_TARGETS:paths.length===9?CLI_GIT_TARGETS:null
  ensure(allowed!==null&&allowed.every(p=>paths.includes(p)),'CLI target corpus must be exact original pair or union of all four or expanded six or browser seven or baseline eight or git nine')
}
const FUNCTION_SYNTAX=new Set(['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression','MethodDefinition','ObjectMethod','ClassMethod','ClassPrivateMethod'])
function noFunctionSyntax(path){
  const todo=[parseAst(bytes(path).toString('utf8'))]
  while(todo.length){
    const node=todo.pop()
    if(!node||typeof node!=='object')continue
    if(FUNCTION_SYNTAX.has(node.type))return false
    for(const child of Object.values(node))if(child&&typeof child==='object')todo.push(child)
  }
  return true
}
/** Exactly one narrowly audited zero-function exception, never zero lines/branches. */
export function strictCliComplete(root,relativePath,path,data){
  ensure(CLI_GIT_TARGETS.includes(relativePath)&&sourcePath(root,relativePath)===path,'CLI target metric source mismatch')
  validFile(data,path);ensure(!emptyFile(data),'CLI target uninstrumented')
  const summary=libCoverage.createCoverageMap({[path]:structuredClone(data)}).fileCoverageFor(path).toSummary().toJSON()
  for(const metric of ['lines','statements','functions','branches']){
    const item=summary[metric]
    if(metric==='functions'&&item.total===0&&relativePath==='tests/quality/verify-coverage.mjs'){
      ensure(item.covered===0&&item.pct===100&&Object.keys(data.fnMap).length===0&&Object.keys(data.f).length===0&&noFunctionSyntax(path),'verify-coverage zero functions must be structural')
    }else ensure(item.total>0&&item.covered===item.total&&item.pct===100,`target incomplete or unmeasured: ${path} ${metric}`)
  }
  return summary
}

export function prepareSubset(root,fullPath,directory,targetPaths){
  canonical(root,'directory');canonical(fullPath,'file')
  validateCliTargets(targetPaths)
  const input=bytes(fullPath),fullHash=sha256(input),full=JSON.parse(input.toString('utf8'))
  ensure(record(full)&&Object.keys(full).length>=2,'invalid full coverage map')
  const subset={},targets=[],folded=new Set()
  for(const relativePath of targetPaths){
    const path=sourcePath(root,relativePath),fold=path.toLowerCase().normalize('NFC')
    ensure(!folded.has(fold),'duplicate alias target');folded.add(fold)
    ensure(Object.hasOwn(full,path),'target missing from original coverage')
    validFile(full[path],path);ensure(!emptyFile(full[path]),'empty target mapping cannot be qualified')
    targets.push({relativePath,path,sourceSha256:hashFile(path)})
    subset[path]=structuredClone(full[path])
  }
  ensure(hashFile(fullPath)===fullHash,'original full report changed')
  newDirectory(directory)
  const subsetPath=join(directory,'coverage-final.json');writeJson(subsetPath,subset)
  const actual=readJson(subsetPath);assert.deepEqual(actual,subset,'subset changed counters or maps')
  for(const t of targets)ensure(hashFile(t.path)===t.sourceSha256,'target source changed before subset emission')
  ensure(hashFile(fullPath)===fullHash,'original full report changed during subset emission')
  const proof={version:1,root,fullPath,fullSha256:fullHash,fullFileCount:Object.keys(full).length,subsetPath,subsetSha256:hashFile(subsetPath),targets}
  writeJson(join(directory,'subset-proof.json'),proof)
  return proof
}
if(process.argv[1]&&pathToFileURL(realpathSync(process.argv[1])).href===import.meta.url){
  const [root,full,dest,...targets]=process.argv.slice(2)
  ensure(root&&full&&dest,'usage: node prepare-cli-subset.mjs ROOT FULL_JSON NEW_SUBSET_DIR TARGET...');validateCliTargets(targets)
  console.log(JSON.stringify(prepareSubset(realpathSync(root),realpathSync(full),resolve(dest),targets),null,2))
}
