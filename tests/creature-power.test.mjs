import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {scoreCreatureStack,attackDefenseFactor,creatureCombatTraits} from '../web/creature-power.mjs';
import {adviseCreatureExchange} from '../web/creature-exchange-advisor.mjs';
const definitions=JSON.parse(fs.readFileSync(new URL('../mod/goonk/Content/config/creatures.json',import.meta.url)));
const unit=(key,count)=>{const c=definitions[key];return{key:'goonk:'+key,id:key,name:c.name.singular,count,attack:c.attack,defense:c.defense,damageMin:c.damage.min,damageMax:c.damage.max,health:c.hitPoints,speed:c.speed,aiValue:c.aiValue,fightValue:c.fightValue,shots:c.shots||0};};
const plain={name:'Unit',count:10,attack:10,defense:10,health:20,damageMin:4,damageMax:6,speed:8,combatTraits:{abilities:[]}};

test('four royal Adibou do not replace 79 triple-strike Paingpaing based on an inherited AI value',()=>{
 const adibou=unit('adibouRoyal',4),paingpaing=unit('paingpaingExalted',79),a=scoreCreatureStack(adibou),p=scoreCreatureStack(paingpaing);
 assert.equal(a.attacksPerTurn,1);assert.equal(p.attacksPerTurn,3);
 assert.equal(a.physicalRoundDamage,100);assert.equal(a.magicRoundDamage,50);
 assert.equal(p.physicalRoundDamage,1303.5);assert.equal(p.magicRoundDamage,0);
 assert(p.total>a.total*2);
 const roster=[{...paingpaing,slot:0},...Array.from({length:6},(_,i)=>({...plain,id:'strong'+i,slot:i+1,count:1000}))];
 const advice=adviseCreatureExchange(adibou,roster);
 assert.equal(advice.targetSlot,0);assert.equal(advice.verdict,'not-recommended');assert(advice.deltaPercent<0);
 const rows=Object.fromEntries(advice.comparison.map(row=>[row.key,row]));
 assert.equal(rows.attacks.targetDisplay,'3');assert.equal(rows.roundDamage.targetDisplay,(1304).toLocaleString('fr-FR'));assert.equal(rows.magicDamage.candidateDisplay,'50');
});

test('AI values, translated ability text and rank labels never inflate the estimate',()=>{
 const base=scoreCreatureStack(unit('paingpaingExalted',79));
 const modified=scoreCreatureStack({...unit('paingpaingExalted',79),aiValue:1e9,fightValue:1e9,rank:99,abilities:['Magic, double attack, résurrection','Triple nose']});
 assert.equal(modified.total,base.total);
 assert.equal(scoreCreatureStack({...unit('paingpaingExalted',79),name:'Nom traduit',abilities:['Autre texte']}).total,base.total);
});

test('physical counts scale linearly and injured health only affects the top creature',()=>{
 assert.equal(scoreCreatureStack({...plain,count:0}).total,0);
 const ten=scoreCreatureStack(plain),twenty=scoreCreatureStack({...plain,count:20});
 assert(Math.abs(twenty.total-ten.total*2)<=1);
 assert.equal(scoreCreatureStack({...plain,currentHealth:5}).totalHealth,185);
 assert.equal(scoreCreatureStack({...plain,currentHealth:500}).totalHealth,200);
});

test('attack and defence use the actual asymmetric game factors and caps',()=>{
 assert.equal(attackDefenseFactor(20,10),1.5);
 assert.equal(attackDefenseFactor(10,20),.75);
 assert.equal(attackDefenseFactor(1000,0),5);
 assert(Math.abs(attackDefenseFactor(0,1000)-.3)<1e-10);
});

test('native double shots do not become double melee attacks and ammunition is finite',()=>{
 const archer={...plain,key:'core:marksman',combatTraits:undefined,shooter:true,shots:24};
 assert.equal(creatureCombatTraits(archer).rangedAttacks,2);assert.equal(creatureCombatTraits(archer).meleeAttacks,1);
 assert.equal(scoreCreatureStack(archer).physicalRoundDamage,100);
 assert.equal(scoreCreatureStack({...archer,remainingShots:0}).physicalRoundDamage,25);
 // One shot turn, then two melee turns over the three-turn horizon.
 assert(Math.abs(scoreCreatureStack({...archer,remainingShots:1}).physicalRoundDamage-100/3)<1e-9);
});

test('chance-based attack spells use their native per-creature damage and trigger probability',()=>{
 const bird={...plain,key:'core:thunderbird',combatTraits:undefined,count:3};
 assert.equal(scoreCreatureStack(bird).magicRoundDamage,6);
 const three={...plain,count:3,combatTraits:{abilities:[{type:'ADDITIONAL_ATTACK',val:2},{type:'SPELL_AFTER_ATTACK',subtype:'spell.magicArrow',val:50,addInfo:[1,0]},{type:'CREATURE_SPELL_POWER',val:100}]}};
 assert.equal(scoreCreatureStack(three).magicRoundDamage,60);
});

test('manual casting consumes an action and cannot stack a full attack with every cast',()=>{
 const caster={...plain,count:1,damageMin:10,damageMax:10,combatTraits:{abilities:[{type:'SPELLCASTER',subtype:'spell.magicArrow',val:1},{type:'CASTS',val:1},{type:'CREATURE_SPELL_POWER',val:900}]}};
 const score=scoreCreatureStack(caster);
 assert(Math.abs(score.roundDamage-40)<1e-9);
 assert(Math.abs(score.physicalRoundDamage-20/3)<1e-9);
 assert.equal(scoreCreatureStack({...caster,remainingCasts:0}).roundDamage,10);
});

test('conditional bonuses are disclosed rather than granted without their conditions',()=>{
 const bonus={...plain,combatTraits:{abilities:[{type:'ADDITIONAL_ATTACK',val:8,limiters:{type:'STACK_EXPERIENCE_LIMITER',minRank:9}}]}};
 const score=scoreCreatureStack(bonus);
 assert.equal(score.attacksPerTurn,1);assert.equal(score.total,scoreCreatureStack(plain).total);assert(score.conditional);
});

test('movement and role notes do not manufacture combat power gains',()=>{
 const army=Array.from({length:7},(_,slot)=>({...plain,id:slot,slot,speed:8}));
 const advice=adviseCreatureExchange({...plain,id:99,speed:8,shooter:true,shots:24},army);
 assert.equal(advice.deltaPercent,0);assert.equal(advice.verdict,'neutral');
 assert(advice.teamNotes.some(note=>/tireur/.test(note.text)));
});

test('morale penalties account for the surviving living army, not the incoming zombie alone',()=>{
 const zombie={...plain,id:99,count:1,nativeFlags:{undead:true,living:false}},weak={...plain,id:0,slot:0,count:1};
 const army=[weak,...Array.from({length:6},(_,i)=>({...plain,id:i+1,slot:i+1,count:1000}))];
 const advice=adviseCreatureExchange(zombie,army);
 assert(advice.netDelta<-scoreCreatureStack(zombie).total*10);assert.equal(advice.verdict,'not-recommended');
});

test('undead and other morale-immune creatures never gain power from a morale value',()=>{
 for(const nativeFlags of[{undead:true},{nonLiving:true},{noMorale:true}])assert.equal(scoreCreatureStack({...plain,nativeFlags,morale:3}).total,scoreCreatureStack({...plain,nativeFlags,morale:0}).total);
});

test('compact rosters have empty slots, and merging spells uses the actual merged stack',()=>{
 const candidate=unit('adibouRoyal',4),existing={...unit('adibouRoyal',4),slot:0};
 const merge=adviseCreatureExchange(candidate,[existing]);
 assert.equal(merge.netDelta,scoreCreatureStack({...existing,count:8}).total-scoreCreatureStack(existing).total);
 assert.equal(adviseCreatureExchange(candidate,[]).action,'add');
 assert.equal(adviseCreatureExchange(candidate,[plain,null,null,null,null,null,null]).action,'add');
});
