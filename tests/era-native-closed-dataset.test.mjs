import test from 'node:test';
import assert from 'node:assert/strict';
import filesystem from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {createProductionObjectResolvers} from '../scripts/era-bridge/objects/production-resolvers.mjs';

test('review candidates and registered creatures preserve source shots and final Archer profiles',{skip:!process.env.TUM_NATIVE_CLOSED_REVIEW},()=>{
 const outputRoot=path.resolve(process.env.TUM_NATIVE_CLOSED_REVIEW);
 const projectRoot=path.resolve(process.env.TUM_PROJECT_ROOT||process.cwd());
 const sourceRoot=path.resolve(process.env.TUM_SOURCE_ROOT||process.env.TUM_SOURCE||'../Third-Upgrade-Mod-Full');
 const {byEra,byNative}=createProductionObjectResolvers({projectRoot,sourceRoot});
 const read=filename=>JSON.parse(filesystem.readFileSync(path.join(outputRoot,filename)));
 const report=read('native-closed-import-review.json');
 const candidates=read('content/config/native-closed-creatures.candidate.json');
 const profiles=read('content/config/era-bridge-experience.candidate.json').creatures;
 const reviewedIds=[239,265,266,298,315,318,319,328];
 const definitionFor=sourceId=>byNative.get(byEra.get(sourceId))??candidates['eraCreature'+sourceId];

 assert.equal(report.activationReady,false);
 assert(!filesystem.existsSync(path.join(outputRoot,'mod.json')));
 assert.deepEqual(report.candidateIds,reviewedIds.filter(sourceId=>!byEra.has(sourceId)));
 assert.equal(profiles['core:archangel'].fullRank10,147000);
 assert.equal(profiles['tum-era:redBonesDragon'].fullRank10,147000);
 const skeletonProfile=profiles['third-upgrades:skeletonKnight']??Object.entries(profiles).find(([name])=>/skeletonKnight/i.test(name))?.[1];
 assert.equal(skeletonProfile.experienceMultiplier,.5);
 for(const sourceId of [265,266,298,319]){
  const profile=profiles['tum-era:eraCreature'+sourceId];
  assert.equal(profile.fullRank10,147000);
  assert.equal(profile.rank11Extra,14700);
 }
 assert.equal(definitionFor(318).shots,12);
 assert.equal(definitionFor(328).shots,0,'Source shooter with zero ammo stays zero; no invented ammunition');
 for(const sourceId of reviewedIds){
  const definition=definitionFor(sourceId);
  assert.equal(Object.values(definition.abilities).filter(ability=>ability.type==='SKELETON_TRANSFORMER_TARGET').length,1);
 }
 for(const sourceId of report.candidateIds){
  const record=report.records.find(entry=>entry.eraId===sourceId);
  assert.equal(record.obligations.length,0);
  assert.equal(record.experienceFinalization.usesNativeLevel,false);
  for(const asset of record.assets){
   const bytes=filesystem.readFileSync(path.join(outputRoot,asset.path));
   assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),asset.sha256);
   assert.equal(bytes.length,asset.bytes);
  }
 }
});
