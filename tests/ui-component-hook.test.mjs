import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {requiresUiLibrary,importsUiLibrary,nativeActionViolations,violations,muiOnlyViolations} from '../scripts/check-ui-components.mjs';
const markup="const panel=document.createElement('section');panel.innerHTML='<header>Title</header><button>OK</button>';";
test('UI guard covers new screens and leaves logic and library internals alone',()=>{
 assert.deepEqual(violations(['outputs/large-catalogue.json','game-data/binary.bin'],()=>{throw Error('Unrelated data must never be read');}),[]);
 assert(requiresUiLibrary('web/new-screen.mjs',markup));assert(!requiresUiLibrary('web/logic.mjs','export const count=3;'));assert(!requiresUiLibrary('web/ui/new-component.mjs',markup));assert(!requiresUiLibrary('tests/screen.test.mjs',markup));
 assert(importsUiLibrary("import {useScreenComponents} from './ui/components.mjs';"));assert.deepEqual(violations(['web/a.mjs','web/b.mjs'],file=>file.endsWith('a.mjs')?markup:"import {buttonMarkup} from './ui/components.mjs';"+markup),['web/a.mjs']);
 assert(requiresUiLibrary('src/screens/Army.tsx','export const Army=()=> <section><Button>Recruit</Button></section>;'));
 assert(importsUiLibrary("import {Button} from '../ui/components.mjs';"));
 assert(importsUiLibrary("import {ScreenShell} from '../ui/heroes-kit.mjs';"));
 assert(importsUiLibrary("import {ArmyGrid} from '../ui/game-components.mjs';"));
 assert(importsUiLibrary("import {renderMarkup} from './ui/material-components.mjs';"));
 assert(requiresUiLibrary('src/components/Army.tsx',"import Button from '@mui/material/Button';export const Army=()=> <Button>Recruit</Button>;"));
 assert(!requiresUiLibrary('src/pages/ArmyPage.tsx',"import {ArmyContainer} from '../containers/ArmyContainer';export const ArmyPage=()=> <ArmyContainer/>;"));
 assert(requiresUiLibrary('src/pages/ArmyPage.tsx',"import {ArmyContainer} from '../containers/ArmyContainer';export const ArmyPage=()=> <div><ArmyContainer/></div>;"));
 assert(!requiresUiLibrary('src/pages/ArmyPage.test.tsx','export const Probe=()=> <p>Army</p>;'));
 assert(!requiresUiLibrary('src/providers/ArmyProvider.tsx','export const ArmyProvider=()=> <ArmyContext value={army}/>;'));
 assert(requiresUiLibrary('src/providers/ArmyProvider.tsx','export const ArmyProvider=()=> <button>Army</button>;'));
 assert(!requiresUiLibrary('src/ui/Army.tsx','export const Army=()=> <Button>Recruit</Button>;'));
});
test('game compositions render through MUI, including content surfaces',()=>{
 const file='src/ui/game/army.jsx';
 assert.deepEqual(muiOnlyViolations([file],()=>'<button>Upgrade</button>'),[file]);
 assert.deepEqual(muiOnlyViolations([file],()=>"h('div',null,'Army')"),[file]);
 assert.deepEqual(muiOnlyViolations([file],()=>'<Box component="button">Upgrade</Box>'),[file]);
 assert.deepEqual(muiOnlyViolations([file],()=>'<Box component="section"><Button>Upgrade</Button></Box>'),[]);
});
test('pre-commit reads the index, rejects copied UI, and installer is idempotent',()=>{
 const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'goonk-ui-hook-')),git=(...args)=>execFileSync('git',args,{cwd,stdio:'pipe'});
 try{
  for(const dir of ['scripts','.githooks','web','src/browser/engine','tests/quality'])fs.mkdirSync(path.join(cwd,dir),{recursive:true});
  for(const file of ['scripts/check-ui-components.mjs','scripts/check-migration-handover.mts','src/browser/required-value.mts','scripts/install-ui-hook.mts','.githooks/pre-commit','prettier.config.mts','tests/quality/package.json','tests/quality/git-quality.mjs','tests/quality/check-format.mts','tests/quality/check-staged-lint.mjs','tests/quality/migration-renames.mts','tests/quality/migration-native-probe.mts','tests/quality/migration-http-response.mts','tests/quality/migration-guard-layouts.mts','tests/quality/migration-game-fixtures.mts','tests/quality/migration-wog-fixtures.mts','tests/quality/migration-worker-fixtures.mts','tests/quality/migration-named-orders.mts','src/browser/engine/order-codes.mts','tests/quality/migration-scenarios.mts','tests/quality/migration-storage-captures.mts','tests/quality/migration-phone-bounds.mts','tests/quality/migration-shell-entries.mts','tests/quality/migration-replay-scope.mts','tests/quality/migration-narrowing-guards.mts','tests/quality/migration-guard-aliases.mts','tests/quality/migration-guard-imports.mts','tests/quality/migration-file-reader.mts','tests/quality/migration-json-reader.mts','tests/quality/migration-guard-fixed-key.mts','tests/quality/migration-required-guard.mts','tests/quality/migration-browser-guards.mts','tests/quality/migration-guard-blocks.mts','tests/quality/migration-guard-return.mts','tests/quality/migration-reload-guard.mts','tests/quality/check-erased-module.mts','tests/quality/executable-module-tree.mts','tests/quality/rewrite-migration-imports.mts'])fs.copyFileSync(file,path.join(cwd,file));
  fs.writeFileSync(path.join(cwd,'tests/quality/eslint-suppressions.json'),'{}\n');
  fs.writeFileSync(path.join(cwd,'tests/quality/eslint.config.mjs'),'export default [{files:["**/*.mjs"],rules:{"id-length":["error",{min:3}]}}]\n');
  fs.writeFileSync(path.join(cwd,'tests/quality/pnpm-workspace.yaml'),'verifyDepsBeforeRun: false\n');
  fs.symlinkSync(path.resolve('node_modules'),path.join(cwd,'node_modules'),'dir');
  fs.symlinkSync(path.resolve('tests/quality/node_modules'),path.join(cwd,'tests/quality/node_modules'),'dir');
  git('init','-q');git('config','user.name','Test');git('config','user.email','test@example.com');git('add','tests/quality/eslint-suppressions.json');git('commit','-q','-m','base');
  const hooks=path.join(cwd,'.git/hooks'),old=path.join(hooks,'pre-commit');fs.writeFileSync(old,'#!/bin/sh\nprintf preserved > hook-ran\n');fs.chmodSync(old,0o755);
  for(let i=0;i<2;i++)execFileSync(process.execPath,['scripts/install-ui-hook.mts'],{cwd});
  assert(fs.readFileSync(old+'.before-ui','utf8').includes('preserved'));
  const file=path.join(cwd,'web/new-screen.mjs'),validSource="import { buttonMarkup } from './ui/components.mjs'\n\nexport const panel = `${buttonMarkup({ label: 'OK' })}<header>Title</header>`\n";
  const run=()=>spawnSync('sh',[old],{cwd,encoding:'utf8',env:{...process.env,PATH:path.dirname(process.execPath)+':'+process.env.PATH}});
  fs.writeFileSync(file,markup);git('add','web/new-screen.mjs');fs.writeFileSync(file,validSource);
  const missingHandover=run();assert.notEqual(missingHandover.status,0);assert.match(missingHandover.stderr,/MIGRATION_TYPESCRIPT\.md/);
  const lotPath='docs/typescript-migration/lots/SESSION-test.md';
  fs.mkdirSync(path.join(cwd,path.dirname(lotPath)),{recursive:true});
  fs.writeFileSync(path.join(cwd,lotPath),'Vérification du hook et prochaine action\n');
  fs.writeFileSync(path.join(cwd,'MIGRATION_TYPESCRIPT.md'),`| Dernier relais | [Session](${lotPath}) |\n`);
  git('add','MIGRATION_TYPESCRIPT.md',lotPath);
  const rejected=run();assert.notEqual(rejected.status,0);assert.match(rejected.stderr,/web\/new-screen.mjs/);assert(!fs.existsSync(path.join(cwd,'hook-ran')),'Chained hooks run only after the UI check passes');
  git('add','web/new-screen.mjs');fs.writeFileSync(file,markup);const accepted=run();assert.equal(accepted.status,0,accepted.stderr);assert.equal(fs.readFileSync(path.join(cwd,'hook-ran'),'utf8'),'preserved');
 }finally{fs.rmSync(cwd,{recursive:true,force:true});}
});
test('semantic text colours meet Material contrast requirements',()=>{
 const css=fs.readFileSync('web/ui/tokens.css','utf8'),tokens=Object.fromEntries([...css.matchAll(/--ui-([\w-]+):\s*(#[0-9a-f]{6})/gi)].map(m=>[m[1],m[2]]));
 const luminance=hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
 for(const [foreground,background]of [['on-surface','surface'],['on-surface-variant','surface-high'],['on-primary','primary'],['on-primary-container','primary-container'],['on-secondary','secondary-container'],['on-error','error']]){const values=[luminance(tokens[foreground]),luminance(tokens[background])].sort((a,b)=>b-a);assert((values[0]+.05)/(values[1]+.05)>=4.5,foreground+'/'+background);}
});

test('native action factories must use real MUI controls',()=>{
 assert.deepEqual(nativeActionViolations(['web/example.mjs'],()=>"document.createElement('button')"),['web/example.mjs']);
 assert.deepEqual(nativeActionViolations(['web/example.mjs'],()=>"createUIElement('button')"),[]);
});
