import {creatureCombatProfiles,damageSpells,combatRules} from './creature-combat-profiles-data.mjs';
const number=(value,fallback=0)=>Number.isFinite(Number(value))?Number(value):fallback;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const referenceStats=[5,15,25],horizon=3;
const average=values=>values.reduce((sum,value)=>sum+value,0)/values.length;
const spellKey=value=>String(value||'').split(/[.:]/).at(-1).toLowerCase();
const modeApplies=(bonus,ranged)=>!bonus.effectRange||bonus.effectRange==='NO_LIMIT'||bonus.effectRange===(ranged?'ONLY_DISTANCE_FIGHT':'ONLY_MELEE_FIGHT');
const flagTypes={shooter:'SHOOTER',flying:'FLYING',blocksRetaliation:'BLOCKS_RETALIATION',attacksAllAdjacent:'ATTACKS_ALL_ADJACENT',mindImmune:'MIND_IMMUNITY',chargeImmune:'CHARGE_IMMUNITY'};
// Stats already include the bonuses published by the engine. Never apply
// PRIMARY_SKILL/STACK_HEALTH/CREATURE_DAMAGE or an experience rank twice.
const statTypes=new Set(['PRIMARY_SKILL','STACK_HEALTH','STACKS_SPEED','CREATURE_DAMAGE','SHOTS','CASTS','LIVING','UNDEAD','NON_LIVING','NO_MORALE','CREATURE_GROWTH','CREATURE_GROWTH_PERCENT','KING','SIEGE_WEAPON']);
const supportedTypes=new Set([...Object.values(flagTypes),...statTypes,'NO_MELEE_PENALTY','ADDITIONAL_ATTACK','CREATURE_SPELL_POWER','SPECIFIC_SPELL_POWER','SPELL_AFTER_ATTACK','SPELLCASTER','GENERAL_DAMAGE_PREMY','PERCENTAGE_DAMAGE_BOOST','GENERAL_DAMAGE_REDUCTION','ENEMY_DEFENCE_REDUCTION']);

export function creatureCombatTraits(unit){
 const key=String(unit?.key||'').toLowerCase();
 const source=unit?.combatTraits||creatureCombatProfiles[key]||creatureCombatProfiles['core:'+key];
 const bonuses=Object.values(source?.abilities||[]).filter(Boolean);
 const unconditional=bonuses.filter(bonus=>!bonus.limiters&&!bonus.propagator&&(!bonus.valueType||bonus.valueType==='BASE_NUMBER'));
 const sum=(type,ranged=false,subtype)=>unconditional.filter(b=>b.type===type&&modeApplies(b,ranged)&&(subtype===undefined||b.subtype===subtype)).reduce((total,b)=>total+number(b.val),0);
 const flags=Object.fromEntries(Object.entries(flagTypes).map(([name,type])=>[name,typeof unit?.nativeFlags?.[name]==='boolean'?unit.nativeFlags[name]:unconditional.some(b=>b.type===type)]));
 const moraleFlag=(name,type)=>typeof unit?.nativeFlags?.[name]==='boolean'?unit.nativeFlags[name]:unconditional.some(b=>b.type===type);
 const undead=moraleFlag('undead','UNDEAD'),moraleEnabled=!undead&&!moraleFlag('nonLiving','NON_LIVING')&&!moraleFlag('noMorale','NO_MORALE');
 flags.shooter=typeof unit?.shooter==='boolean'?unit.shooter:flags.shooter||number(unit?.shots)>0;
 const attacks=ranged=>Math.max(1,number(source?.[ranged?'rangedAttacks':'meleeAttacks'],1+sum('ADDITIONAL_ATTACK',ranged)));
 return{source,bonuses:unconditional,sum,flags,undead,moraleEnabled,meleeAttacks:attacks(false),rangedAttacks:attacks(true),conditional:bonuses.some(b=>!unconditional.includes(b)||!supportedTypes.has(b.type))};
}

// Same attack/defence factors and caps as VCMI's DamageCalculator. The three
// references avoid treating an absolute attack stat as a universal damage bonus.
export function attackDefenseFactor(attack,defense){
 const difference=attack-defense;
 return difference>=0?1+Math.min(combatRules.attackPointDamageFactorCap,difference*combatRules.attackPointDamageFactor):1-Math.min(combatRules.defensePointDamageFactorCap,-difference*combatRules.defensePointDamageFactor);
}

export function moraleActionFactor(morale){
 const value=clamp(Math.trunc(number(morale)),-3,3);
 return value>0?1+combatRules.goodMoraleChance[value-1]/combatRules.moraleDiceSize:value<0?1-combatRules.badMoraleChance[-value-1]/combatRules.moraleDiceSize:1;
}

function spellDamage(traits,bonus,count){
 const key=spellKey(bonus.subtype),spell=damageSpells[key];if(!spell)return null;
 const mastery=clamp(Math.floor(number(bonus.type==='SPELLCASTER'?bonus.val:bonus.addInfo?.[0])),0,3);
 const specific=traits.bonuses.filter(b=>b.type==='SPECIFIC_SPELL_POWER'&&spellKey(b.subtype)===key).reduce((sum,b)=>sum+number(b.val),0);
 return specific>0?specific*count:Math.floor(traits.sum('CREATURE_SPELL_POWER')*count/100)*spell.power+spell.base[mastery];
}

export function scoreCreatureStack(unit){
 const count=Math.max(0,Math.floor(number(unit?.count)));
 if(!unit?.name||!count)return{total:0,unitPower:0,statPower:0,engineValue:0,totalDamage:0,totalHealth:0,physicalRoundDamage:0,magicRoundDamage:0,roundDamage:0,attacksPerTurn:0,effectsMultiplier:1,tags:[],abilityCount:0,rank:0,conditional:false};
 const traits=creatureCombatTraits(unit),{flags,sum}=traits;
 const attack=Math.max(0,number(unit.attack)),defense=Math.max(0,number(unit.defense));
 const damageMin=Math.max(0,number(unit.damageMin,1)),damageMax=Math.max(damageMin,number(unit.damageMax,damageMin));
 const totalDamage=(damageMin+damageMax)/2*count,health=Math.max(1,number(unit.health,1));
 const totalHealth=Math.max(0,health*count-(unit.currentHealth===undefined?0:health-clamp(number(unit.currentHealth),0,health)));
 const shots=Math.max(0,number(unit.remainingShots,number(unit.shots,flags.shooter?Infinity:0)));
 const shootingTurns=flags.shooter?Math.min(horizon,Math.ceil(shots/traits.rangedAttacks)):0;
 const rangedAttacks=flags.shooter?Math.min(shots,horizon*traits.rangedAttacks)/horizon:0;
 const meleeAttacks=traits.meleeAttacks*(horizon-shootingTurns)/horizon;
 const meleePenalty=flags.shooter&&!traits.bonuses.some(b=>b.type==='NO_MELEE_PENALTY')?0.5:1;
 const damageBonus=ranged=>1+Math.max(-100,number(unit.physicalDamageBonus,sum('GENERAL_DAMAGE_PREMY',ranged))+number(ranged?unit.rangedDamageBonus:unit.meleeDamageBonus,traits.bonuses.filter(b=>b.type==='PERCENTAGE_DAMAGE_BOOST'&&modeApplies(b,ranged)&&(b.subtype===undefined||b.subtype===(ranged?1:0))).reduce((value,b)=>value+number(b.val),0)))/100;
 let physicalRoundDamage=totalDamage*(rangedAttacks*damageBonus(true)+meleeAttacks*meleePenalty*damageBonus(false));
 let magicRoundDamage=0,conditional=traits.conditional||number(unit.experienceRank)>0;
 for(const ranged of[false,true]){
  const attacks=ranged?rangedAttacks:meleeAttacks,spells=new Map();
  for(const bonus of traits.bonuses.filter(b=>b.type==='SPELL_AFTER_ATTACK'&&modeApplies(b,ranged))){
   const mode=number(bonus.addInfo?.[1]);if(mode!==0&&mode!==(ranged?1:2))continue;
   const key=spellKey(bonus.subtype)+':'+number(bonus.addInfo?.[2],-1),previous=spells.get(key);
   spells.set(key,{...bonus,val:Math.min(100,number(bonus.val)+number(previous?.val)),addInfo:[Math.max(number(bonus.addInfo?.[0]),number(previous?.addInfo?.[0])),mode]});
  }
  for(const bonus of spells.values()){const damage=spellDamage(traits,bonus,count);if(damage===null)conditional=true;else magicRoundDamage+=damage*clamp(number(bonus.val),0,100)/100*attacks;}
 }
 // Casting consumes an action: replace attacks with a better limited cast,
 // rather than adding every cast to a full physical turn.
 const castDamage=Math.max(0,...traits.bonuses.filter(b=>b.type==='SPELLCASTER').map(b=>{const damage=spellDamage(traits,b,count);if(damage===null)conditional=true;return damage||0;}));
 const casts=Math.max(0,number(unit.remainingCasts,sum('CASTS')));
 const castShare=castDamage>physicalRoundDamage+magicRoundDamage?Math.min(horizon,casts)/horizon:0;
 physicalRoundDamage*=1-castShare;magicRoundDamage=magicRoundDamage*(1-castShare)+castDamage*castShare;
 const defenseIgnored=clamp(sum('ENEMY_DEFENCE_REDUCTION'),0,100)/100;
 const offense=physicalRoundDamage*average(referenceStats.map(d=>attackDefenseFactor(attack,d*(1-defenseIgnored))))+magicRoundDamage;
 const reduction=ranged=>clamp(traits.bonuses.filter(b=>b.type==='GENERAL_DAMAGE_REDUCTION'&&modeApplies(b,ranged)&&(b.subtype===undefined||b.subtype===-1||b.subtype===(ranged?1:0))).reduce((value,b)=>value+number(b.val),0),0,90)/100;
 const incoming=average(referenceStats.map(a=>attackDefenseFactor(a,defense)))*average([1-reduction(false),1-reduction(true)]);
 const effectiveHealth=totalHealth/Math.max(.03,incoming);
 // Mobility is a small tie-breaker, not repeated attacks or extra damage.
 const speedFactor=clamp(1+(number(unit.speed,8)-8)*.015,.9,1.12);
 const total=Math.round(Math.sqrt(Math.max(0,offense)*moraleActionFactor(traits.moraleEnabled?unit.morale:0)*effectiveHealth)*speedFactor*10);
 const tags=Object.keys(flagTypes).filter(name=>flags[name]).map(name=>name==='blocksRetaliation'?'noRetaliation':name==='attacksAllAdjacent'?'allAdjacent':name);
 const attacksPerTurn=(rangedAttacks+meleeAttacks)*(1-castShare);
 if(attacksPerTurn>1)tags.push('multiAttack');if(magicRoundDamage>0)tags.push('attackSpell');
 return{total,unitPower:Math.round(total/count),statPower:total/count,engineValue:0,totalDamage:Math.round(totalDamage),totalHealth,physicalRoundDamage,magicRoundDamage,roundDamage:physicalRoundDamage+magicRoundDamage,attacksPerTurn,castsPerTurn:castShare,effectsMultiplier:totalDamage>0?(physicalRoundDamage+magicRoundDamage)/totalDamage:1,tags,abilityCount:traits.bonuses.length,rank:Math.max(0,number(unit.experienceRank)),conditional:conditional||!traits.source||['flying','blocksRetaliation','attacksAllAdjacent','mindImmune','chargeImmune'].some(name=>flags[name])};
}
