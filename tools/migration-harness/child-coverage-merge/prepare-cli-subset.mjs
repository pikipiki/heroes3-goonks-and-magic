import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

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

export function prepareSubset(root,fullPath,directory,targetPaths){
  canonical(root,'directory');canonical(fullPath,'file')
  ensure(Array.isArray(targetPaths)&&targetPaths.length===2&&new Set(targetPaths).size===2,'exactly two distinct explicit targets required')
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
  ensure(root&&full&&dest&&targets.length===2,'usage: node prepare-cli-subset.mjs ROOT FULL_JSON NEW_SUBSET_DIR TARGET_A TARGET_B')
  console.log(JSON.stringify(prepareSubset(realpathSync(root),realpathSync(full),resolve(dest),targets),null,2))
}
