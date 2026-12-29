import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {priorBaselineKeys, verifiedMigrationRenames} from '../tests/quality/migration-renames.mts';

const require = createRequire(import.meta.url);
const {parse} = require('@babel/parser');
const parserVersion = require('@babel/parser/package.json').version;
export const baselinePath = 'docs/typescript-migration/comment-baseline.json';
export const inScope = name => /\.(?:[cm]?[jt]sx?)$/.test(name) &&
  (!name.includes('/') || /^(?:web|src|scripts|tests?|work\/browser-tests|docs)\//.test(name));
const fingerprint = comment => createHash('sha256').update(comment.type + '\0' + comment.value).digest('hex');
const protection = value => /@license|@preserve|copyright|SPDX-License-Identifier/i.test(value) ? 'legal-or-license' :
  /@ts-|eslint|istanbul|\bc8\b|\bv8\b|sourceMappingURL|sourceURL|#__PURE__|@__PURE__|@jsx|<reference\s|@type\b|@typedef\b|@param\b|@returns?\b|@template\b|@satisfies\b/.test(value) ? 'tooling-or-types-review' : null;

export function analyzeComments(source, filename) {
  const plugins = [];
  if (/\.[cm]?tsx?$/.test(filename)) {
    plugins.push(['typescript', {dts: /\.d\.[cm]?ts$/.test(filename)}]);
  }
  if (/\.[jt]sx$/.test(filename)) plugins.push('jsx');
  const parsed = parse(source, {sourceType:'unambiguous', plugins, attachComment:false});
  const comments = parsed.comments.map(comment => ({...comment, fingerprint:fingerprint(comment), protection:protection(comment.value)}));
  const touched = new Set(), protectedLines = new Set();
  let masked = '', offset = 0;
  for (const comment of comments) {
    masked += source.slice(offset, comment.start) + source.slice(comment.start, comment.end).replace(/[^\r\n]/g, ' ');
    offset = comment.end;
    const last = comment.loc.end.line;
    for (let line = comment.loc.start.line; line <= last; line++) {
      touched.add(line);
      if (comment.protection) protectedLines.add(line);
    }
  }
  masked += source.slice(offset);
  const lines = masked.split(/\r?\n/);
  const fullLines = [...touched].filter(line => !lines[line - 1].trim());
  const counts = {};
  for (const comment of comments) counts[comment.fingerprint] = (counts[comment.fingerprint] || 0) + 1;
  return {counts, comments, metrics:{comments:comments.length, commentLines:touched.size,
    fullCommentOnlyLines:fullLines.length, mixedLines:touched.size-fullLines.length,
    protectedCandidateLines:fullLines.filter(line => protectedLines.has(line)).length,
    narrativeCandidateLines:fullLines.filter(line => !protectedLines.has(line)).length}};
}

const git = (root, args) => execFileSync('git', args, {cwd:root, encoding:'utf8', maxBuffer:16*1024*1024, stdio:['ignore','pipe','pipe']});
export function inventory(root) {
  const names = git(root, ['ls-files','-z']).split('\0').filter(name => name && inScope(name));
  const metrics = {files:names.length, comments:0, commentLines:0, fullCommentOnlyLines:0, mixedLines:0, protectedCandidateLines:0, narrativeCandidateLines:0};
  const files = {}, areas = {}, failures = [];
  for (const name of names) {
    try {
      const analyzed = analyzeComments(fs.readFileSync(path.join(root,name),'utf8'),name);
      if (analyzed.comments.length) files[name] = analyzed.counts;
      const area = name.startsWith('work/') ? 'work/browser-tests' : name.split('/')[0];
      areas[area] ??= {files:0,comments:0,fullCommentOnlyLines:0,narrativeCandidateLines:0};
      areas[area].files++;
      for (const [key,value] of Object.entries(analyzed.metrics)) {
        metrics[key] += value;
        if (key in areas[area]) areas[area][key] += value;
      }
    } catch (error) { failures.push({file:name,error:error.message}); }
  }
  return {schema:1, sourceCommit:git(root,['rev-parse','HEAD']).trim(), parser:{name:'@babel/parser',version:parserVersion},
    scope:'Tracked first-party JS/JSX/TS/MTS/CTS sources in web, src, scripts, tests, test, work/browser-tests and docs; root-level scripts. Native engine, Qt XML, outputs and ignored/untracked files excluded.',
    metrics, areas, files, failures};
}

export function growth(current, allowed) {
  const added = [];
  for (const [file,counts] of Object.entries(current)) for (const [hash,count] of Object.entries(counts)) {
    const extra = count - (allowed[file]?.[hash] || 0);
    if (extra > 0) added.push({file,fingerprint:hash,extra});
  }
  return added;
}

export function compareBaseline(current, baseline) {
  return {added:growth(current,baseline), stale:growth(baseline,current)};
}

export function main(args) {
  const mode = args[0] || 'check';
  if (!['inventory','init','check','shrink'].includes(mode)) throw Error('Use inventory, init, check or shrink.');
  const option = key => {const i=args.indexOf(key);return i < 0 ? undefined : args[i+1];};
  const root = path.resolve(option('--root') || git(process.cwd(),['rev-parse','--show-toplevel']).trim());
  const report = inventory(root);
  if (report.failures.length) throw Error('Unparsed files: ' + JSON.stringify(report.failures));
  if (mode === 'inventory') {process.stdout.write(JSON.stringify(report,null,2)+'\n');return;}
  const target = path.join(root,baselinePath);
  if (mode === 'init') {
    if (fs.existsSync(target)) throw Error('Baseline already exists; use shrink.');
    fs.mkdirSync(path.dirname(target),{recursive:true});
    fs.writeFileSync(target,JSON.stringify(report,null,2)+'\n');
    console.log('Initial comment baseline recorded:',report.metrics);
    return;
  }
  const baseline = JSON.parse(fs.readFileSync(target,'utf8'));
  if (baseline.schema !== 1 || !baseline.files || !Array.isArray(baseline.failures) || baseline.failures.length) throw Error('Invalid baseline.');
  const base = option('--base');
  if (base) {
    if (!/^[a-f0-9]{40}$/.test(base)) throw Error('Base must be a full Git SHA.');
    git(root,['cat-file','-e',base+'^{commit}']);
    let previous;
    try {previous = JSON.parse(git(root,['show',base+':'+baselinePath]));}
    catch (error) {
      if (error.status !== 128) throw error;
      console.log('Baseline bootstrap: no reference at the supplied base commit.');
    }
    if (previous) {
      const renames = verifiedMigrationRenames(base, false, root);
      const previousFiles = priorBaselineKeys(previous.files, renames);
      if (growth(baseline.files, previousFiles).length) throw Error('The committed comment baseline may only shrink.');
    }
  }
  const delta = compareBaseline(report.files,baseline.files);
  if (delta.added.length) throw Error('New or changed comments are forbidden: '+JSON.stringify(delta.added));
  if (mode === 'shrink') {
    fs.writeFileSync(target,JSON.stringify(report,null,2)+'\n');
    console.log('Comment baseline reduced:',delta.stale.length,'entries.');
  } else {
    if (delta.stale.length) throw Error('Removed comments must also leave the baseline. Run node scripts/check-comments.mjs shrink.');
    console.log('PASS comment ratchet:',report.metrics.comments,'existing comments; no additions.');
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {main(process.argv.slice(2));} catch (error) {console.error(error.message);process.exitCode=1;}
}
