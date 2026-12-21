// Build a manifest in the trusted CI job from exact retained CLI capture evidence.
// This adapter is intentionally restricted to known checkout dependency roots and
// explicit requested targets; no basename guessing or fabricated coverage.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs'
import { basename, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { mergeChildCoverage, emitReports } from './child-merge.mjs'
import { ignoredConfigAlias } from './eslint-config-alias.mjs'
import { anonymousProof } from './anonymous-coverage.mjs'

const digest = value=>createHash('sha256').update(value).digest('hex')
const bytes = path=>readFileSync(path)
const sha = path=>digest(bytes(path))
const read = path=>JSON.parse(bytes(path).toString('utf8'))
const check = (v,m)=>{if(!v)throw new Error(m)}
const canonicalFile = file=>{check(resolve(file)===file && realpathSync(file)===file && lstatSync(file).isFile(),`not canonical regular file: ${file}`);return file}
const canonicalDirectory = path=>{const p=resolve(path);check(realpathSync(p)===p && lstatSync(p).isDirectory(),`not canonical directory: ${path}`);return p}
const within = (root,path)=>{const rel=relative(root,path);return rel!==''&&rel!=='..'&&!rel.startsWith(`..${sep}`)&&!isAbsolute(rel)}
const canonicalUrl = url=>{check(typeof url==='string' && url.startsWith('file:'),'unsupported file URL');const path=fileURLToPath(url);check(pathToFileURL(path).href===url && resolve(path)===path,'noncanonical URL');return path}

export function buildManifest(root,unitPath,captureRoot,targetPaths) {
  root=canonicalDirectory(root)
  unitPath=canonicalFile(resolve(unitPath));captureRoot=canonicalDirectory(captureRoot)
  check(targetPaths.length>0&&new Set(targetPaths).size===targetPaths.length,'missing or duplicate explicit targets')
  const targets=new Set(targetPaths)
  const unit=read(unitPath)
  const sourceMap=new Map()
  for(const path of Object.keys(unit)) {
    canonicalFile(path);check(within(root,path),'unit file escaped checkout')
    const projectPath=relative(root,path).split(sep).join('/')
    sourceMap.set(projectPath,{path:projectPath,sha256:sha(path),unit:true,child:targets.has(projectPath)?'merge':'none'})
  }
  for(const path of targets) check(sourceMap.has(path),`target has no unit report map: ${path}`)
  // Fixed audit boundary: only actual checkout dependency directories, no broad
  // parent directory and no inference from a path merely containing node_modules.
  const dependencyRoots=[join(root,'node_modules'),join(root,'tests/quality/node_modules')].filter(existsSync).map(path=>realpathSync(path))
  const audited=[...new Set(dependencyRoots)]
  for(const dir of audited) check(basename(dir)==='node_modules','unexpected dependency root')
  const primary=[];const omitted=[];const seenRaw=new Set();const seenHash=new Set();const processIdentities=new Set()
  const entries=readdirSync(captureRoot,{withFileTypes:true})
  check(entries.length>0,'empty CLI capture root')
  for(const dirent of entries.sort((a,b)=>a.name.localeCompare(b.name))) {
    check(dirent.isDirectory()&&dirent.name.startsWith('invocation-'),'unexpected entry in capture root')
    const invocation=canonicalDirectory(join(captureRoot,dirent.name))
    const mapPath=canonicalFile(join(invocation,'source-map.json'))
    const mapping=read(mapPath)
    check(mapping.version===1&&Array.isArray(mapping.files)&&mapping.files.length>0,'invalid mapping schema')
    const copied=new Map()
    for(const entry of mapping.files) {
      const {projectPath,fixtureUrl,sha256}=entry
      canonicalUrl(fixtureUrl)
      check(typeof projectPath==='string'&&projectPath.split('/').every(p=>p&&p!=='.'&&p!=='..')&&!projectPath.includes('\\')&&!isAbsolute(projectPath),'invalid copied project path')
      const canonical=canonicalFile(join(root,...projectPath.split('/')))
      check(within(root,canonical)&&sha(canonical)===sha256,'canonical copy SHA mismatch')
      check(entry.snapshotPath===`sources/${projectPath}`&&sha(canonicalFile(join(invocation,entry.snapshotPath)))===sha256,'retained snapshot mismatch')
      check(!copied.has(fixtureUrl),'duplicated fixture URL')
      copied.set(fixtureUrl,projectPath)
      const current=sourceMap.get(projectPath)
      if(current) { check(current.sha256===sha256,'inconsistent source binding'); if(current.child==='none')current.child='ignore' }
      else sourceMap.set(projectPath,{path:projectPath,sha256,unit:false,child:'ignore'})
    }
    const ignored=new Set()
    for(const entry of mapping.ignored??[]) {
      canonicalUrl(entry.fixtureUrl);check(!copied.has(entry.fixtureUrl)&&!ignored.has(entry.fixtureUrl),'duplicate ignored fixture URL');ignored.add(entry.fixtureUrl)
    }
    const rawDir=canonicalDirectory(join(invocation,'raw'))
    const raws=readdirSync(rawDir,{withFileTypes:true})
    check(raws.length>0,'empty raw invocation')
    for(const rawEnt of raws.sort((a,b)=>a.name.localeCompare(b.name))) {
      check(rawEnt.isFile(),'unexpected raw child entry')
      const id=/^coverage-([1-9]\d*)-([1-9]\d*)-(0|[1-9]\d*)\.json$/u.exec(rawEnt.name)
      check(id!==null,'non-native child report filename')
      const identity=`${id[1]}:${id[3]}`
      const rawPath=canonicalFile(join(rawDir,rawEnt.name));const rawHash=sha(rawPath)
      check(!seenRaw.has(rawPath)&&!seenHash.has(rawHash)&&!processIdentities.has(identity),'duplicate raw report/process/hash')
      seenRaw.add(rawPath);seenHash.add(rawHash);processIdentities.add(identity)
      const data=read(rawPath);check(Array.isArray(data.result)&&data.result.every(v=>v&&typeof v.url==='string'),'invalid raw result')
      const observedTargets=[...new Set(data.result.map(v=>copied.get(v.url)).filter(p=>targets.has(p)))].sort()
      if(!observedTargets.length) {omitted.push({path:rawPath,sha256:rawHash,copyMap:{path:mapPath,sha256:sha(mapPath)},reason:'no explicitly mapped requested target executed'});continue}
      const ignoredDependencyFiles=new Map()
      for(const script of data.result) {
        if(script.url===''||script.url.startsWith('node:')||copied.has(script.url)||ignored.has(script.url))continue
        if (ignoredConfigAlias(script.url, base=>copied.get(base)==='tests/quality/eslint.config.mjs' && sourceMap.get(copied.get(base))?.child==='ignore')) continue
        const file=canonicalUrl(script.url)
        check(audited.some(dep=>within(dep,file)),`unknown primary child file URL (not mapped or audited dependency): ${script.url}`)
        canonicalFile(file)
        check(!ignoredDependencyFiles.has(file),'duplicate dependency script')
        ignoredDependencyFiles.set(file,{path:file,sha256:sha(file)})
      }
      const lintContext=observedTargets.includes('tests/quality/check-staged-lint.mjs') && [...copied.values()].includes('tests/quality/eslint.config.mjs')
      const gitContext=observedTargets.includes('tests/quality/git-quality.mjs') && data.result.some(script=>copied.get(script.url)==='tests/quality/native-fixtures/git-quality-contract.mjs') && sourceMap.get('tests/quality/native-fixtures/git-quality-contract.mjs')?.child==='ignore' && ignoredDependencyFiles.has(join(root,'tests/quality/node_modules/eslint/lib/linter/linter.js'))
      const generated=anonymousProof(data.result, (lintContext||gitContext) && ignoredDependencyFiles.has(join(root,'tests/quality/node_modules/ajv/lib/compile/index.js')))
      primary.push({path:rawPath,sha256:rawHash,copyMap:{path:mapPath,sha256:sha(mapPath)},ignoredDependencyFiles:[...ignoredDependencyFiles.values()],...(generated.length?{ignoredAnonymousScripts:generated}:{})})
    }
  }
  check(primary.length>0,'no primary raw process with explicitly mapped target')
  return {manifest:{root,unit:{path:unitPath,sha256:sha(unitPath)},sources:[...sourceMap.values()].sort((a,b)=>a.path.localeCompare(b.path)),children:primary,dependencyRoots:audited},omitted}
}

async function main() {
  const [root,unit,capture,output,...targets]=process.argv.slice(2)
  check(root&&unit&&capture&&output&&targets.length,'usage: node merge-actual-cli.mjs ROOT UNIT_JSON CAPTURE_ROOT NEW_OUTPUT TARGET...')
  const dest=resolve(output)
  const {manifest,omitted}=buildManifest(root,unit,capture,targets)
  writeFileSync(`${dest}.manifest.json`,JSON.stringify(manifest,null,2)+'\n',{flag:'wx'})
  writeFileSync(`${dest}.omitted.json`,JSON.stringify(omitted,null,2)+'\n',{flag:'wx'})
  const result=await mergeChildCoverage(manifest)
  emitReports(result,dest)
  const summary=read(join(dest,'coverage-summary.json'))
  console.log(JSON.stringify({targets:Object.fromEntries(targets.map(path=>[path,summary[join(manifest.root,path)]])),primary:manifest.children.length,omitted:omitted.length,output:dest},null,2))
}
if(process.argv[1]&&pathToFileURL(realpathSync(process.argv[1])).href===import.meta.url) await main()
