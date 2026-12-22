import assert from 'node:assert/strict';
import {openNativeAccordion,revealNativeAction,selectNativeOption,selectHeroTab,selectLobbyIncome} from './native-ui-actions.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright-core';
import {silenceTestAudio} from './silent-audio.mjs';
import {readCompletedNativeSave} from './native-save-completed.mjs';
import {readJsonc} from '../../scripts/era-bridge/objects/production-resolvers.mjs';

const origin=process.env.GOONK_TEST_ORIGIN||'http://127.0.0.1:8798';
const usesMouse=process.env.CASES==='desktop'||process.env.CASES?.endsWith('-desktop');
const output=process.env.REVIEW_OUTPUT||'/private/tmp/goonk-mithril-native';
fs.mkdirSync(output,{recursive:true});
const browser=await chromium.launch({headless:true});
const engineDirectory=process.env.GOONK_ENGINE_DIR||'work/downloads/mithril-native-engine';
const sha=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const report={scope:'mithril-sites',completeRules:false,engineSha256:sha(path.join(engineDirectory,'vcmiclient.wasm')),scenarios:[],errors:[]};
const testDifficulty=readJsonc('work/vcmi-wasm/config/difficulty.json');
const testExtraDwellingDefinitions=readJsonc('work/vcmi-wasm/config/objects/dwellings.json');
testExtraDwellingDefinitions.creatureGeneratorCommon.types.archersTower.creatures=[['archer'],['pikeman'],['orc']];
testExtraDwellingDefinitions.creatureGeneratorCommon.types.fireConflux.creatures=[['stormElemental']];
const testMarkets=readJsonc('work/vcmi-wasm/config/objects/markets.json');
const testShrines=readJsonc('work/vcmi-wasm/config/objects/shrine.json');
const testModdables=readJsonc('work/vcmi-wasm/config/objects/moddables.json');
const testHuts=readJsonc('work/vcmi-wasm/config/objects/witchHut.json');
for(const group of Object.values(testDifficulty))for(const rule of Object.values(group))if(rule.resources)rule.resources.mithril=100;
let page;
const wait=(fn,arg,timeout=90000)=>page.waitForFunction(fn,arg,{timeout});
const state=()=>page.evaluate(()=>goonkMobileState);
const command=(...values)=>page.evaluate(values=>Module._vcmiMobileCommand(...values,...Array(6-values.length).fill(0)),values);

function fixture({creatureCostFixture=null,incomeAiFixture=false,incomeAiGoose=false,incomeFixture=false,incomeGoose=false,siteTilesSubtype=false,siteTilesFixture=false,mineTilesFixture=false,fortlessFixture=false,replacementFixture=null,dwellingLevelFixture=false,extraDwellingFixture=false,monthlyFixture=false,grailFixture=null,sourceOptions=false,reroll=null,siege=false,changingMine=false,plainsFight=false,plainsBlock='',universityTwo=false,capitolFixture=false,bluePlainsOwner=false,capitolCapture=false,movementWater=false,creatureRuleFixture=false,ruleActor="core:goblin",ruleAiFight=false,rngIsolation=false,universityAi=false,heroOnMine=false}={}){
 return execFileSync('python3',['-c',String.raw`
import zipfile,json,io,sys,importlib.util
opts=json.loads(sys.argv[1])
with zipfile.ZipFile('maps/000-Goonk.vmap') as archive: entries={n:archive.read(n) for n in archive.namelist()}
objects=[o for o in json.loads(entries['objects.json']) if o['instanceName'] in ['goonkHero','goonkTown','enemyTown']]
for o in objects:
 if o['instanceName']=='goonkHero':
  o['options'].update({'type':'core:christian','experience':0,'army':[{'type':'core:archangel','amount':10}],'artifacts':{'spellbook':'core:spellBook'}})
  if opts['heroOnMine']:o.update({'x':13,'y':11})
  if opts['creatureCostFixture']:o['options']['army']=[{'type':'core:pikeman','amount':10}]
  if opts['reroll']=='university': o['options']['secondarySkills']={'core:wisdom':'basic',**({'core:airMagic':'basic'} if opts['universityTwo'] else {})}
  if opts['reroll']=='hut-rng': o['options']['secondarySkills']={'core:armorer':'basic'}
  if opts['plainsFight']:o['options'].update({'primarySkills':{'attack':0,'defence':0,'spellpower':1,'knowledge':10},'secondarySkills':{'core:leadership':'basic'},'spellBook':['core:bless','core:bloodlust','core:haste','core:slow']})
def site(name,kind,subtype,x,y,owner=None):
 o={'type':'core:'+kind,'subtype':'core:'+subtype,'instanceName':name,'x':x,'y':y,'l':0,'template':{'animation':'AVWpeas.def','mask':['A'],'visitableFrom':['+++','+-+','+++']},'options':{}}
 if owner:o['options']['owner']=owner
 objects.append(o)
if opts['creatureCostFixture'] and opts['creatureCostFixture'].get('purchase'):
 town=next(o for o in objects if o['instanceName']=='goonkTown')
 town['subtype']='core:castle'
 town['options']['buildings']={'allOf':['core:villageHall','core:tavern','core:fort','core:dwellingLvl1','core:dwellingUpLvl1']}
if opts['capitolFixture']:
 import copy
 original=next(o for o in objects if o['instanceName']=='goonkTown')
 original['options']['buildings']['allOf']+=['goonk:townHall','goonk:cityHall','goonk:capitol']
 second=copy.deepcopy(next(o for o in objects if o['instanceName']=='enemyTown'))
 second.update({'instanceName':'secondCapitolTown','x':15,'y':15})
 second['options'].update({'name':'Second Capitol','owner':'red','army':[]})
 second['options']['buildings']={'allOf':['core:'+b for b in ['villageHall','townHall','cityHall','tavern','fort','citadel','castle','mageGuild1','blacksmith','marketplace']]}
 if opts['capitolCapture']:
  second.update({'x':13,'y':12})
  second['options']['owner']='blue'
  second['options']['buildings']['allOf'].append('core:capitol')
 objects.append(second)
if opts['rngIsolation']:
 for x in range(3,15):site('rngControlMine'+str(x),'mine','orePit',x,18,'red')
site('mithrilGold','mine','goldMine',12,11,'red')
site('mithrilOre','mine','orePit',13,11,'red')
site('mithrilEnemy','mine','goldMine',14,11,'blue')
if opts['mineTilesFixture']:site('mithrilNeutral','mine','goldMine',15,11)
if opts['incomeAiFixture']:
 import copy
 hero=copy.deepcopy(next(o for o in objects if o['instanceName']=='goonkHero'))
 hero.update({'instanceName':'blueIncomeHero','x':22,'y':12})
 hero['options'].update({'owner':'blue','type':'core:orrin','artifacts':{'misc1':'tum-era:artifact179'} if opts['incomeAiGoose'] else {}})
 objects.append(hero)
if opts['incomeFixture']:
 for o in objects:
  if o['instanceName'] in ['mithrilGold','mithrilOre']:o['subtype']='core:gemPond'
  if opts['incomeGoose'] and o['instanceName']=='goonkHero':o['options']['artifacts']['misc1']='tum-era:artifact179'

site('mithrilDwelling','creatureGeneratorCommon','guardhouse',12,12,'red')
if opts['reroll'] in ['shrine','rng']:
 site('mithrilShrine','shrineOfMagicLevel1','shrineOfMagicLevel1',10,11)
 objects[-1]['options']['rewardable']={'variables':{'preset':{'spell@gainedSpell':'core:bless'}}}
elif opts['reroll'] in ['hut','hut-rng']:
 site('mithrilHut','witchHut','witchHut',10,11)
 objects[-1]['options']['rewardable']={'variables':{'preset':{'secondarySkill@gainedSkill':'core:offence'}}}
elif opts['reroll']=='university': site('mithrilAdvancedUniversity','university','privateUniversity' if opts['siteTilesSubtype'] else 'object',9,11)
elif opts['reroll']=='weekly-garden': site('weeklyGarden','mysticalGarden','mysticalGarden',9,11)
elif opts['reroll']=='weekly-windmill': site('weeklyWindmill','windmill','windmill',9,11)
elif opts['reroll']=='payout': site('mithrilPayout','waterWheel','waterWheel',9,11)
elif opts['reroll']=='conflux': site('mithrilConflux','creatureGeneratorSpecial','elementalConflux',9,11,'red')
else: site('mithrilMill','windmill','windmill',10,11)
site('mithrilWheel','waterWheel','waterWheel',8,11)
site('mithrilUniversity','university','object',8,12)
site('mithrilShipyard','shipyard','object',13,13,'red')
site('mithrilPortal','monolithOneWayEntrance','monolith1',8,10)
site('mithrilPortalExit','monolithOneWayExit','monolith1',16,16)
if opts['changingMine']:site('mithrilChanging','mine','crystalCavern',15,11,'red')
if opts['plainsFight']:
 objects.append({'type':'core:monster','subtype':'core:peasant','instanceName':'plainsTrainingGuard','x':9,'y':11,'l':0,'template':{'animation':'AVWpeas.def','mask':['A'],'visitableFrom':['+++','+-+','+++']},'options':{'amount':1,'character':'savage','neverFlees':True}})
 if opts['plainsBlock']=='entrance':site('plainsBlockingEntrance','waterWheel','waterWheel',10,12)
if opts['siege']:
 import copy
 objects=objects[:3]
 hero=next(o for o in objects if o['instanceName']=='goonkHero')
 hero['y']=9
 hero['options'].update({'army':[{'type':'core:pikeman','amount':40},{'type':'core:troglodyte','amount':40},{'type':'core:nomad','amount':40}], 'primarySkills':{'attack':0,'defence':0,'spellpower':1,'knowledge':10},'secondarySkills':{'core:leadership':'basic','core:luck':'basic'},'spellBook':['core:bless','core:bloodlust','core:haste','core:slow','core:stoneSkin','core:fireball']})
 enemy=copy.deepcopy(hero)
 enemy.update({'instanceName':'mithrilSiegeAttacker','y':10})
 enemy['options'].update({'type':'core:orrin','owner':'blue','army':[{'type':'core:stoneGolem','amount':500}], 'secondarySkills':{},'artifacts':{},'spellBook':[]})
 objects.append(enemy)
if opts['universityAi']:
 import copy
 blue=copy.deepcopy(next(o for o in objects if o['instanceName']=='goonkHero'))
 blue.update({'instanceName':'mithrilAiUniversityHero','x':9,'y':13})
 blue['options'].update({'type':'core:orrin','owner':'blue','army':[{'type':'core:peasant','amount':1}], 'primarySkills':{'attack':0,'defence':0,'spellpower':0,'knowledge':10},'secondarySkills':{'core:wisdom':'basic','core:airMagic':'basic','core:earthMagic':'basic','core:fireMagic':'expert'},'artifacts':{'spellbook':'core:spellBook'},'spellBook':[]})
 objects.append(blue)
if opts['bluePlainsOwner']:
 import copy
 blue=copy.deepcopy(next(o for o in objects if o['instanceName']=='goonkHero'))
 blue.update({'instanceName':'bluePlainsHero','x':10,'y':10})
 blue['options'].update({'type':'core:orrin','owner':'blue','army':[{'type':'core:peasant','amount':1}],'patrolRadius':0,'artifacts':{},'spellBook':[]})
 objects.append(blue)
if opts['plainsFight'] and opts['plainsBlock']=='underground':
 for o in objects:
  if o['instanceName'] in ['goonkHero','plainsTrainingGuard']:o['l']=1
if opts['creatureRuleFixture']:
 import copy
 objects=[o for o in objects if o['instanceName'] in ['goonkHero','goonkTown','enemyTown']]
 hero=next(o for o in objects if o['instanceName']=='goonkHero')
 hero['options'].update({'army':[{'type':opts['ruleActor'],'amount':1},{'type':'core:ogre','amount':1}],'primarySkills':{'attack':0,'defence':0,'spellpower':1,'knowledge':10},'secondarySkills':{'core:artillery':'basic'},'artifacts':{'spellbook':'core:spellBook','mach1':'core:ballista'}})
 enemy=copy.deepcopy(hero);enemy.update({'instanceName':'creatureRuleEnemy','x':10})
 enemy['options'].update({'type':'core:orrin','owner':'blue','army':[{'type':'core:gnoll','amount':1},{'type':'core:peasant','amount':1}],'artifacts':{}})
 if opts['ruleAiFight']:enemy={'type':'core:monster','subtype':'core:gnoll','instanceName':'creatureRuleEnemy','x':9,'y':11,'l':0,'template':{'animation':'AVWpeas.def','mask':['A'],'visitableFrom':['+++','+-+','+++']},'options':{'amount':1,'character':'savage','neverFlees':True}}
 objects.append(enemy)
if opts['movementWater']:objects=[o for o in objects if o['instanceName'] in ['goonkHero','goonkTown','enemyTown']]
if opts['capitolCapture']:objects=[o for o in objects if o['instanceName'] in ['goonkHero','goonkTown','enemyTown','secondCapitolTown']]
if opts['dwellingLevelFixture']:
 objects=[o for o in objects if o['instanceName'] in ['goonkHero','goonkTown','enemyTown']]
 for index,subtype in enumerate(['guardhouse','ogreFort','trainingGrounds','barracks','estate','mausoleum']):
  site('mithrilLevelDwelling'+str(index),'creatureGeneratorCommon',subtype,10+index*3,11,'red')
if opts['extraDwellingFixture']:
 objects=[o for o in objects if o['instanceName'] in ['goonkHero','goonkTown','enemyTown']]
 for o in objects:
  if o['instanceName']=='goonkHero':o.update({'x':9,'y':11})
  else:o['options']['buildings']={'allOf':['core:villageHall','core:fort'],'noneOf':['core:tavern']}
 for index,subtype in enumerate(['archersTower','guardhouse','boarGlen','nomadTent','airConflux','fireConflux','golemFactory']):
  site('extraDwelling'+str(index),'creatureGeneratorSpecial' if subtype=='golemFactory' else 'creatureGeneratorCommon',subtype,10+index*3,11,'red')
if opts['monthlyFixture']:
 objects=[o for o in objects if o['instanceName'] in ['goonkHero','goonkTown','enemyTown']]
 for o in objects:
  if o['instanceName']=='goonkHero':
   o.update({'x':9,'y':11});o['options']['primarySkills']={'attack':10,'defence':10,'spellpower':10,'knowledge':10}
  else:
   o['options']['buildings']={'allOf':['core:villageHall','core:fort'],'noneOf':['core:tavern']}
 site('monthlyCamp','mercenaryCamp','mercenaryCamp',10,11)
 site('monthlyTower','marlettoTower','marlettoTower',9,12)
if opts['grailFixture']:
 import copy
 hero=copy.deepcopy(next(o for o in objects if o['instanceName']=='goonkHero'));hero.update({'x':4,'y':32})
 original=copy.deepcopy(next(o for o in objects if o['instanceName']=='enemyTown'))
 objects=[hero]
 factions=['castle','rampart','tower','inferno','necropolis','dungeon','stronghold','fortress']
 owners=['red','blue',None,'red','blue',None,'red',None]
 positions=[(8,8),(28,8),(8,18),(28,18),(8,28),(28,28),(18,8),(18,28)]
 if opts['grailFixture'].get('conflux'):
  factions.append('conflux');owners.append(opts['grailFixture']['conflux']);positions.append((18,18))
 for index,(faction,owner,position) in enumerate(zip(factions,owners,positions)):
  town=copy.deepcopy(original);town.update({'instanceName':'grailTown'+str(index),'subtype':'core:'+faction,'x':position[0],'y':position[1]})
  town['options']={'name':'Grail '+faction,'army':[],'hasFort':True,'buildings':{'allOf':['core:villageHall','core:fort','core:dwellingLvl1']+(['core:grail'] if index==1 else []),'noneOf':['core:tavern']}}
  if owner and owner!='neutral':town['options']['owner']=owner
  objects.append(town)
if opts['fortlessFixture']:
 import copy
 hero=copy.deepcopy(next(o for o in objects if o['instanceName']=='goonkHero'));hero.update({'x':7,'y':32})
 original=copy.deepcopy(next(o for o in objects if o['instanceName']=='enemyTown'))
 goonk=copy.deepcopy(next(o for o in objects if o['instanceName']=='goonkTown'))
 objects=[hero]
 factions=['castle','rampart','tower','inferno','necropolis','dungeon','stronghold','fortress','conflux']
 owners=['red','blue',None,'red','blue',None,'red',None,'red']
 ranks=[7,7,1,3,7,3,1,7,7]
 positions=[(8,8),(28,8),(8,18),(28,18),(8,28),(28,28),(18,8),(18,28),(18,18)]
 for index,(faction,owner,rank,position) in enumerate(zip(factions,owners,ranks,positions)):
  town=copy.deepcopy(original);town.update({'instanceName':'fortlessTown'+str(index),'subtype':'core:'+faction,'x':position[0],'y':position[1]})
  fortified=['core:fort']+(['core:citadel'] if rank>=3 else [])+(['core:castle'] if rank==7 else [])
  town['options']={'name':'Fortless '+faction,'army':[],'hasFort':True,'buildings':{'allOf':['core:villageHall','core:dwellingLvl1']+fortified,'noneOf':['core:tavern']}}
  if owner:town['options']['owner']=owner
  objects.append(town)
 goonk.update({'instanceName':'fortlessGoonk','x':8,'y':32});goonk['options'].update({'name':'Fortless goonk','owner':'red','army':[],'hasFort':True,'buildings':{'allOf':['goonk:villageHall','goonk:fort','goonk:citadel','goonk:castle'],'noneOf':['goonk:tavern']}})
 objects.append(goonk)
if opts['replacementFixture']:
 objects=[o for o in objects if o['instanceName'] in ['goonkHero','goonkTown','enemyTown']]
 f=opts['replacementFixture']
 for i in range(f.get('prefix',0)):
  site('replacementPrefix'+str(i),'resource','gold',3+i,3)
  objects[-1]['options']['amount']=500
 if f.get('campfire'):site('replacementTarget','campfire','campfire',9,11)
 else:
  site('replacementTarget','resource',f['resource'],9,11)
  objects[-1]['options']['amount']=f['amount']
  if f.get('guarded'):objects[-1]['options']['guards']=[{'type':'core:peasant','amount':1}]
entries['objects.json']=json.dumps(objects).encode()
terrain=json.loads(entries['surface_terrain.json'])
if opts['extraDwellingFixture'] or opts['dwellingLevelFixture'] or opts['fortlessFixture']:terrain=[['gr0_' for _ in row] for row in terrain]
for y,row in enumerate(terrain):
 for x in range(len(row)):
  if 20<=x<=22 or 20<=y<=22: row[x]='rc0_'
if opts['movementWater']:
 for y in range(10,18):
  for x in range(5,18):terrain[y][x]='wt0_'
if opts['plainsBlock']=='rock':terrain[12][10]='rc0_'
if opts['plainsBlock']=='water':terrain[12][10]='wt0_'
if opts['plainsBlock']=='underground':entries['underground_terrain.json']=json.dumps(terrain).encode()
entries['surface_terrain.json']=json.dumps(terrain).encode()
header=json.loads(entries['header.json']);header['name']='000 - Mithril native validation'
if opts['monthlyFixture'] or opts['extraDwellingFixture'] or opts['dwellingLevelFixture'] or opts['replacementFixture'] or opts['fortlessFixture']:header['events']=[]
if opts['grailFixture']:
 for day in [1,3]:
  header.setdefault('events',[]).append({'name':'private grail query day'+str(day),'firstOccurrence':day-1,'nextOccurrence':0,'humanAffected':1,'computerAffected':0,'players':['red'],'message':{'exactStrings':[str(day)],'localStrings':None,'message':[0],'numbers':None,'stringsTextID':None}})
if opts['fortlessFixture']:
 header.setdefault('events',[]).append({'name':'private forts day1','firstOccurrence':0,'nextOccurrence':0,'humanAffected':1,'computerAffected':0,'players':['red'],'message':{'exactStrings':['1'],'localStrings':None,'message':[0],'numbers':None,'stringsTextID':None}})
 header.setdefault('events',[]).append({'name':'private forts day3','firstOccurrence':2,'nextOccurrence':0,'humanAffected':1,'computerAffected':0,'players':['red'],'message':{'exactStrings':['3'],'localStrings':None,'message':[0],'numbers':None,'stringsTextID':None}})
if opts['sourceOptions']:
 header.setdefault('events',[]).extend([
  {'name':'private mithril option source','firstOccurrence':499,'nextOccurrence':0,'humanAffected':1,'computerAffected':0,'players':['red'],'message':{'exactStrings':['ZVSE private native mithril option query'],'localStrings':None,'message':[0],'numbers':None,'stringsTextID':None}},
  {'name':'private mithril option next day','firstOccurrence':1,'nextOccurrence':0,'humanAffected':1,'computerAffected':0,'players':['red'],'message':{'exactStrings':['2'],'localStrings':None,'message':[0],'numbers':None,'stringsTextID':None}}
 ])
if opts['mineTilesFixture'] or opts['siteTilesFixture'] or opts['incomeFixture']:
 for day in range(3,16):header.setdefault('events',[]).append({'name':'mine tile day '+str(day),'firstOccurrence':day-1,'nextOccurrence':0,'humanAffected':1,'computerAffected':0,'players':['red'],'message':{'exactStrings':[str(day)],'localStrings':None,'message':[0],'numbers':None,'stringsTextID':None}})
if opts['replacementFixture'] and opts['replacementFixture'].get('observeReady'):
 header.setdefault('events',[]).append({'name':'inspect initial source170 counters','firstOccurrence':0,'nextOccurrence':0,'humanAffected':1,'computerAffected':0,'players':['red'],'message':{'exactStrings':['1'],'localStrings':None,'message':[0],'numbers':None,'stringsTextID':None}})
if opts['creatureCostFixture'] and opts['creatureCostFixture'].get('priceCalendar'):
 header['events']=[e for e in header.get('events',[]) if 'ZVSE' in str(e.get('message',{}))]
 for day in range(1,10):
  for color,offset in [('red',0),('blue',100)]:
   header['events'].append({'name':'private price '+color+str(day),'firstOccurrence':day-1,'nextOccurrence':0,'humanAffected':1 if color=='red' else 0,'computerAffected':1 if color=='blue' else 0,'players':[color],'message':{'exactStrings':[str(day+offset)],'localStrings':None,'message':[0],'numbers':None,'stringsTextID':None}})
if opts['universityAi']:header['allowedArtifacts']={'anyOf':['core:speculum']}
if opts['reroll']=='rng':header['allowedSpells']={'anyOf':['core:bless','core:haste','core:slow']}
if opts['reroll']=='hut-rng':header['allowedAbilities']={'noneOf':['core:eagleEye']}
if opts['plainsBlock']=='underground':header['mapLevels']['underground']={'width':36,'height':36,'index':1,'layer':'core:underground'}
entries['header.json']=json.dumps(header).encode()
for name in ['english.json','french.json']:
 text=json.loads(entries[name]);text['mapName']='000 - Mithril native validation';entries[name]=json.dumps(text).encode()
spec=importlib.util.spec_from_file_location('normalize','scripts/normalize-map-instances.py');mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod);entries=mod.normalize(entries)
out=io.BytesIO()
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as archive:
 for name,data in entries.items():archive.writestr(name,data)
sys.stdout.buffer.write(out.getvalue())
`,JSON.stringify({creatureCostFixture,incomeAiFixture,incomeAiGoose,incomeFixture,incomeGoose,siteTilesSubtype,siteTilesFixture,mineTilesFixture,fortlessFixture,replacementFixture,dwellingLevelFixture,extraDwellingFixture,monthlyFixture,grailFixture,sourceOptions,reroll,siege,changingMine,plainsFight,plainsBlock,universityTwo,capitolFixture,bluePlainsOwner,capitolCapture,movementWater,creatureRuleFixture,ruleActor,ruleAiFight,rngIsolation,universityAi,heroOnMine})]);
}

async function boot({halfPricesChoice=null,incomeAiPercent=null,incomePercent=null,fortlessChoice=null,preserveAiFortsChoice=null,fortlessConfigured=false,preserveAiFortsConfigured=false,displayMithrilChoice=null,resourceMithrilChoice=null,nativeSeed=0,weeklyMithrilChoice=null,invertedSpeedsChoice=null,invertedSpeedsConfigured=false,groundedFliersChoice=null,groundedFliersConfigured=false,extraDwellingChoice=null,extraDwellingsConfigured=false,neutralTown=false,monthlyChoice=null,monthlyConfigured=false,grailChoice=null,grailsConfigured=false,save,scriptProgram,expectedDialog,viewport,wogChoice=null,enabled=true,henchmen=false,funds=100,preserveRewards=false,weeklyMines=false,dailyPlains=false,multipleCapitols=false,doubleMovement=false,allDoubleAttack=false,allBreath=false,goldFunds=null,aiFunds=null,...options}={}){
 let mapChoices=null;
 if(process.env.WOG_MAP_RULE_OPTIONS==='1'&&!save){
  mapChoices=[dailyPlains,allDoubleAttack,doubleMovement,weeklyMines,multipleCapitols,allBreath].map(value=>value?1:0);
  dailyPlains=!dailyPlains;allDoubleAttack=!allDoubleAttack;doubleMovement=!doubleMovement;
  weeklyMines=!weeklyMines;multipleCapitols=!multipleCapitols;allBreath=!allBreath;
 }
 const classic=process.env.CASES==='classic'||process.env.CASES==='display-classic'||process.env.CASES==='live-levels-classic';
 const desktop=usesMouse;
 page=await browser.newPage({viewport:viewport||(classic?{width:1024,height:768}:desktop?{width:1440,height:900}:{width:844,height:390}),hasTouch:!desktop});
 if(classic)await page.addInitScript(()=>window.addEventListener('goonk-state',event=>{window.goonkMobileState=event.detail;}));
 await silenceTestAudio(page);
 if(process.env.MITHRIL_DISPLAY_LANGUAGE)await page.addInitScript(language=>localStorage.setItem('heroes-goonk.language',language),process.env.MITHRIL_DISPLAY_LANGUAGE);
 page.on('pageerror',error=>report.errors.push(error.message));
 page.on('console',message=>{fs.appendFileSync(path.join(output,'console.log'),message.text().slice(0,2000)+'\n');if(message.text().includes('Temporary game startup failed'))page._startupFailed=true;});
 const difficulty=structuredClone(testDifficulty);
 for(const group of Object.values(difficulty))for(const rule of Object.values(group))if(rule.resources){rule.resources.mithril=funds;if(goldFunds!==null)rule.resources.gold=goldFunds;}
 if(aiFunds!==null)for(const rule of Object.values(difficulty.ai))if(rule.resources)rule.resources.mithril=aiFunds;
 if(options.fortlessFixture)for(const rule of Object.values(difficulty.ai))if(rule.resources)rule.resources.gold=0;
 const markets=options.reroll==='university'?structuredClone(testMarkets):null;
 if(markets){markets.university.types.object.offer={wisdom:1,airMagic:1,earthMagic:1,fireMagic:1};if(options.siteTilesSubtype)markets.university.lastReservedIndex=1;if(options.siteTilesSubtype)markets.university.types.privateUniversity={...structuredClone(markets.university.types.object),index:1,offer:['wisdom','airMagic','earthMagic','fireMagic'].map(skill=>({anyOf:[skill]})),templates:{private:{animation:'AVWpeas.def',mask:['A'],visitableFrom:['+++','+-+','+++']}}};}
 const shrines=preserveRewards||options.reroll==='rng'?structuredClone(testShrines):null;
 if(preserveRewards)shrines.shrineOfMagicLevel1.types.shrineOfMagicLevel1.rewards[0].resources={gold:{min:1001,max:9999}};
 if(options.reroll==='rng')shrines.shrineOfMagicLevel1.types.shrineOfMagicLevel1.variables.spell.gainedSpell={anyOf:['bless']};
 const huts=options.reroll==='hut-rng'?structuredClone(testHuts):null;
 if(huts)huts.witchHut.types.witchHut.variables.secondarySkill.gainedSkill={anyOf:['offence']};
 const cleanManifest=process.env.GOONK_CLEAN_MANIFEST==='1'?JSON.parse(execFileSync('git',['show','HEAD:mod/tum-era/mod.json'],{encoding:'utf8'})):null;
 const translations=Object.fromEntries(['english','french'].map(language=>[language,readJsonc('mod/tum-era/content/translation/tum-era-ui-'+language+'.json')]));
 const creatureRules=options.creatureRuleFixture?{actor:options.ruleActor||'core:goblin',ai:!!options.ruleAiFight,grantedFlight:!!options.ruleGrantedFlight,excludedFlyer:!!options.ruleExcludedFlyer}:null;
 const moddables=options.changingMine?structuredClone(testModdables):null;
 if(moddables)moddables.mine.types.crystalCavern.defaultQuantity=123;
 await page.addInitScript(({creatureCostFixture,incomeAiFixture,fortlessConfigured,preserveAiFortsConfigured,reviewLanguage,nativeSeed,enabled,henchmen,difficulty,markets,shrines,huts,moddables,weeklyMines,dailyPlains,multipleCapitols,doubleMovement,allDoubleAttack,allBreath,grailsConfigured,monthlyConfigured,extraDwellingsConfigured,groundedFliersConfigured,invertedSpeedsConfigured,neutralTown,dwellingLevelFixture,extraDwellingFixture,extraDwellingDefinitions,creatureRules,translations,cleanManifest,scriptProgram})=>{
  sessionStorage.setItem('heroes-goonk.storage-failed','true');
  let module;
  Object.defineProperty(window,'Module',{configurable:true,get:()=>module,set:value=>{
   module=value;let callMain;
   Object.defineProperty(value,'callMain',{configurable:true,set:fn=>{callMain=fn;},get:()=>function(...args){
    if(nativeSeed||reviewLanguage||incomeAiFixture||creatureCostFixture){const dir='/home/web_user/.config/vcmi';value.FS.mkdirTree(dir);value.FS.writeFile(dir+'/settings.json',JSON.stringify({...nativeSeed?{server:{seed:nativeSeed}}:{},...reviewLanguage?{general:{language:reviewLanguage==='fr'?'french':'english'}}:{},...(incomeAiFixture||creatureCostFixture)?{ai:{adventureEnemyAI:'EmptyAI',adventureAlliedAI:'EmptyAI'}}:{}}));}
    const file='/home/web_user/.local/share/vcmi/Mods/tum-era/mod.json';
    const manifest=cleanManifest?structuredClone(cleanManifest):JSON.parse(value.FS.readFile(file,{encoding:'utf8'}));
    manifest.settings??={};manifest.settings.modules??={};manifest.settings.modules.mithrilEnhancements=enabled;
    manifest.settings.modules.henchmen=henchmen;
    value.FS.writeFile('/config/difficulty.json',JSON.stringify(difficulty));
    if(markets)value.FS.writeFile('/config/objects/markets.json',JSON.stringify(markets));
    if(shrines)value.FS.writeFile('/config/objects/shrine.json',JSON.stringify(shrines));
    if(huts)value.FS.writeFile('/config/objects/witchHut.json',JSON.stringify(huts));
    if(moddables)value.FS.writeFile('/config/objects/moddables.json',JSON.stringify(moddables));
    if(extraDwellingFixture){value.FS.writeFile('/config/objects/dwellings.json',JSON.stringify(extraDwellingDefinitions));}
    const directory='/home/web_user/.local/share/vcmi/Mods/tum-era/content/config';
    value.FS.mkdirTree(directory);value.FS.writeFile(directory+'/wog-map-rules.json',JSON.stringify({mapRules:{113:!!creatureCostFixture?.halfPrices,111:groundedFliersConfigured,112:invertedSpeedsConfigured,114:dailyPlains,115:allDoubleAttack,128:allBreath,121:doubleMovement,122:weeklyMines,124:multipleCapitols,130:grailsConfigured,123:monthlyConfigured,117:extraDwellingsConfigured,131:fortlessConfigured,sourceOptions:{67:neutralTown,144:preserveAiFortsConfigured}}}));
    if(creatureCostFixture){
     manifest.creatures??=[];manifest.creatures.push('config/source-cost-alias-test.json');
     value.FS.writeFile(directory+'/source-cost-alias-test.json',JSON.stringify({'core:pikeman':{fightValue:creatureCostFixture.fightValue,cost:{wood:1,mercury:2,ore:3,sulfur:4,crystal:5,gems:6,gold:creatureCostFixture.gold??127,'wake-of-gods.mithril:mithril':37}}}));
    }
    if(creatureCostFixture?.purchase){
     manifest.creatures.push('config/source-price-upgrade-test.json');
     value.FS.writeFile(directory+'/source-price-upgrade-test.json',JSON.stringify({'core:halberdier':{cost:{wood:1,mercury:2,ore:3,sulfur:4,crystal:5,gems:6,gold:141,'wake-of-gods.mithril:mithril':37}}}));
    }
    if(dwellingLevelFixture){manifest.creatures??=[];manifest.creatures.push('config/mithril-dwelling-levels-test.json');value.FS.writeFile(directory+'/mithril-dwelling-levels-test.json',JSON.stringify({'core:vampireLord':{upgrades:['core:ogreMage']}}));}
    if(creatureRules){
     manifest.settings.modules.commanders=false;
     const patch={};for(const key of [creatureRules.actor,'core:gnoll','core:peasant','core:ogre'])patch[key]={hitPoints:1000000,attack:0,defense:0,speed:key===creatureRules.actor?20:key==='core:ogre'?4:1,damage:{min:key===creatureRules.actor?10:1,max:key===creatureRules.actor?10:1},abilities:{mapRuleTestNoMorale:{type:'NO_MORALE'}}};
     if(creatureRules.excludedFlyer)patch[creatureRules.actor].abilities.mapRuleTestFlight={type:'FLYING'};
     if(creatureRules.grantedFlight){manifest.artifacts??=[];manifest.artifacts.push('config/wog-flight-grant-test.json');value.FS.writeFile(directory+'/wog-flight-grant-test.json',JSON.stringify({'core:spellBook':{bonuses:[{type:'FLYING'}]}}));}
     if(creatureRules.ai)patch[creatureRules.actor].abilities.mapRuleTestNoCounter={type:'ADDITIONAL_RETALIATION',val:-1};
     manifest.creatures??=[];manifest.creatures.push('config/wog-creature-rule-test.json');value.FS.writeFile(directory+'/wog-creature-rule-test.json',JSON.stringify(patch));
     manifest.settings.combat??={};manifest.settings.combat.layouts??={};const attacker=creatureRules.ai?[19,155,87,121,53,36,70]:[19,53,87,121,155,36,70],defender=[20,21,88,122,156,37,71];
     manifest.settings.combat.layouts.default={tacticsAllowed:false,obstaclesAllowed:false,attackerCommander:137,defenderCommander:149,attackerUnits:attacker,defenderUnits:defender,attackerUnitsLoose:Array.from({length:7},()=>attacker),attackerUnitsTight:Array.from({length:7},()=>attacker),defenderUnitsLoose:Array.from({length:7},()=>defender),defenderUnitsTight:Array.from({length:7},()=>defender)};
    }
    const translationsDirectory='/home/web_user/.local/share/vcmi/Mods/tum-era/content/translation';value.FS.mkdirTree(translationsDirectory);
    for(const [language,strings] of Object.entries(translations))value.FS.writeFile(translationsDirectory+'/tum-era-ui-'+language+'.json',JSON.stringify(strings));
    if(incomeAiFixture){manifest.settings??={};manifest.settings.resources??={};manifest.settings.resources.weeklyBonusesAI={knight:{gold:700}};}
    if(scriptProgram){
     const root='/home/web_user/.local/share/vcmi/Mods/wake-of-gods/Mods/mapSupport/Content/config/era-campaigns/';
     const registry=JSON.parse(value.FS.readFile(root+'registry.json',{encoding:'utf8'}));
     const entry=registry.programs.find(item=>item.id==='cave-gerfrex');if(!entry)throw Error('Missing private source fixture slot');
     const program=JSON.parse(value.FS.readFile(root+'cave-gerfrex.json',{encoding:'utf8'}));
     Object.assign(program,scriptProgram);entry.enabled=true;entry.programSha256=scriptProgram.sha256;
     value.FS.writeFile(root+'cave-gerfrex.json',JSON.stringify(program));value.FS.writeFile(root+'registry.json',JSON.stringify(registry));
    }
    value.FS.writeFile(file,JSON.stringify(manifest));
    try{return callMain.apply(value,args);}catch(error){window.goonkEngineStartupError=String(error)+' root='+JSON.stringify(value.FS.readdir('/'))+' cwd='+value.FS.cwd();throw error;}
   }});
  }});
 },{creatureCostFixture:options.creatureCostFixture??null,incomeAiFixture:!!options.incomeAiFixture,fortlessConfigured,preserveAiFortsConfigured,reviewLanguage:process.env.MITHRIL_DISPLAY_LANGUAGE,nativeSeed,enabled,henchmen,difficulty,markets,shrines,huts,moddables,weeklyMines,dailyPlains,multipleCapitols,doubleMovement,allDoubleAttack,allBreath,grailsConfigured,monthlyConfigured,extraDwellingsConfigured,groundedFliersConfigured,invertedSpeedsConfigured,neutralTown,dwellingLevelFixture:!!options.dwellingLevelFixture,extraDwellingFixture:!!options.extraDwellingFixture,extraDwellingDefinitions:testExtraDwellingDefinitions,creatureRules,translations,cleanManifest,scriptProgram});
 await page.goto(origin+'/game.html?mobile='+(classic?'0':'1'));
 await wait(()=>{const classic=location.search.includes('mobile=0');if(classic)window.Module?._vcmiMobileEnable?.(2);return window.goonkEngineStartupError||(window.goonkMobileState?.mode==='menu'&&(classic||window.goonkSessionRecovery?.phase==='done'));},null,240000).catch(async error=>{console.error(await page.evaluate(()=>{let log='';try{log=Module.FS.readFile('/home/web_user/.cache/vcmi/VCMI_Client_log.txt',{encoding:'utf8'});}catch(e){log=String(e);}return{startup:String(window.goonkEngineStartupError),log};}));throw error;});
 const startup=await page.evaluate(()=>{if(!window.goonkEngineStartupError)return null;let log='';try{log=Module.FS.readFile('/home/web_user/.cache/vcmi/VCMI_Client_log.txt',{encoding:'utf8'});}catch{}return {error:String(goonkEngineStartupError),log};});
 if(startup)throw Error(JSON.stringify(startup));
 if(save){
  await page.evaluate(bytes=>{Module.FS.mkdirTree('/home/web_user/.local/share/vcmi/Saves');Module.FS.writeFile('/home/web_user/.local/share/vcmi/Saves/Goonk-auto.vsgm1',new Uint8Array(bytes));},save);
  await command(23);await wait(()=>goonkMobileState.mode==='load'&&goonkMobileState.lobbyReady&&goonkMobileState.maps?.length);
  const selection=(await state()).maps.find(row=>/Goonk-auto/i.test(row.name+' '+row.file));assert(selection);
  await command(27,selection.index);await command(22);
 }else{
  await page.evaluate(bytes=>{for(const name of ['001-Goonks.vmap','003-Goonks-WoG.vmap']){
   const file='/home/web_user/.local/share/vcmi/Maps/'+name;
   try{Module.FS.stat(file);Module.FS.writeFile(file,new Uint8Array(bytes));}catch{}
  }},[...fixture({...options,sourceOptions:!!scriptProgram})]);
  await command(20,1);await wait(()=>goonkMobileState.mode==='lobby'&&goonkMobileState.lobbyReady);
  await wait(()=>goonkMobileState.maps?.some(row=>row.name==='000 - Mithril native validation'));
  const map=(await state()).maps.find(row=>row.name==='000 - Mithril native validation');
  if(classic)await command(21);
  else await page.locator('#mobile-map-select').selectOption(String(map.index),{force:true});
  await wait(()=>goonkMobileState.selectedMap==='000 - Mithril native validation');
  if(mapChoices){
   assert((await state()).wogOptions.length>=13,'Native map rule catalogue advertised');
   for(let index=0;index<mapChoices.length;++index){
    await command(109,index+7,mapChoices[index]);
    await wait(({index,value})=>goonkMobileState.wogOptions[index+7]===value,{index,value:mapChoices[index]});
   }
   report.mapRuleChoices??=[];report.mapRuleChoices.push(mapChoices);
  }
  if(wogChoice!==null&&classic){await command(109,6,wogChoice);await wait(value=>goonkMobileState.wogOptions[6]===value,wogChoice);}
  if(wogChoice!==null&&!classic){
   assert((await state()).wogOptions.length>=7,'Extended option advertised by native engine');
   const form=await openNativeAccordion(page,'.wog-options',{mouse:desktop});
   const choice=form.locator(`input[data-wog-option="6"][value="${wogChoice}"]`).locator('..');
   await choice.scrollIntoViewIfNeeded();await choice[desktop?'click':'tap']();
   await wait(value=>goonkMobileState.wogOptions[6]===value,wogChoice);
   assert.equal(await form.locator('input[data-wog-option="6"]:checked').inputValue(),String(wogChoice));
  }
  for(const [index,value]of [[22,fortlessChoice],[23,preserveAiFortsChoice],[25,halfPricesChoice]])if(value!==null){
   assert((await state()).wogOptions.length>=24,'Fortification options advertised by native engine');
   const form=page.locator('.wog-options');await openNativeAccordion(page,'.wog-options',{mouse:desktop});
   const choice=form.locator(`input[data-wog-option="${index}"][value="${value}"]`).locator('..');await choice.scrollIntoViewIfNeeded();await choice[desktop?'click':'tap']();await wait(({index,value})=>goonkMobileState.wogOptions[index]===value,{index,value});
  }
  if(displayMithrilChoice!==null){
   assert((await state()).wogOptions.length>=22,'Mithril display choice advertised by native engine');
   if(classic){await command(109,21,displayMithrilChoice);await wait(value=>goonkMobileState.wogOptions[21]===value,displayMithrilChoice);}
   else{
    const form=page.locator('.wog-options');await openNativeAccordion(page,'.wog-options',{mouse:desktop});
    const choice=form.locator(`input[data-wog-option="21"][value="${displayMithrilChoice}"]`).locator('..');
    await choice.scrollIntoViewIfNeeded();await choice[desktop?'click':'tap']();
    await wait(value=>goonkMobileState.wogOptions[21]===value,displayMithrilChoice);
   }
  }
  if(resourceMithrilChoice!==null&&classic){await command(109,20,resourceMithrilChoice);await wait(value=>goonkMobileState.wogOptions[20]===value,resourceMithrilChoice);}
  if(resourceMithrilChoice!==null&&!classic){
   assert((await state()).wogOptions.length>=21,'Resource mithril option advertised by native engine');
   const form=page.locator('.wog-options');await openNativeAccordion(page,'.wog-options',{mouse:desktop});
   const choice=form.locator(`input[data-wog-option="20"][value="${resourceMithrilChoice}"]`).locator('..');
   await choice.scrollIntoViewIfNeeded();await choice[desktop?'click':'tap']();
   await wait(value=>goonkMobileState.wogOptions[20]===value,resourceMithrilChoice);
  }
  if(weeklyMithrilChoice!==null&&classic){await command(109,19,weeklyMithrilChoice);await wait(value=>goonkMobileState.wogOptions[19]===value,weeklyMithrilChoice);}
  if(weeklyMithrilChoice!==null&&!classic){
   assert((await state()).wogOptions.length>=20,'Weekly mithril option advertised by native engine');
   const form=page.locator('.wog-options');await openNativeAccordion(page,'.wog-options',{mouse:desktop});
   const choice=form.locator(`input[data-wog-option="19"][value="${weeklyMithrilChoice}"]`).locator('..');
   await choice.scrollIntoViewIfNeeded();await choice[desktop?'click':'tap']();
   await wait(value=>goonkMobileState.wogOptions[19]===value,weeklyMithrilChoice);
  }
  if(invertedSpeedsChoice!==null){
   assert((await state()).wogOptions.length>=19,'Inverted speed option advertised by native engine');
   const form=page.locator('.wog-options');await openNativeAccordion(page,'.wog-options',{mouse:desktop});
   const choice=form.locator(`input[data-wog-option="18"][value="${invertedSpeedsChoice}"]`).locator('..');
   await choice.scrollIntoViewIfNeeded();await choice[desktop?'click':'tap']();
   await wait(value=>goonkMobileState.wogOptions[18]===value,invertedSpeedsChoice);
  }
  if(groundedFliersChoice!==null){
   assert((await state()).wogOptions.length>=18,'Grounded flier option advertised by native engine');
   const form=page.locator('.wog-options');await openNativeAccordion(page,'.wog-options',{mouse:desktop});
   const choice=form.locator(`input[data-wog-option="17"][value="${groundedFliersChoice}"]`).locator('..');
   await choice.scrollIntoViewIfNeeded();await choice[desktop?'click':'tap']();
   await wait(value=>goonkMobileState.wogOptions[17]===value,groundedFliersChoice);
  }
  if(extraDwellingChoice!==null){
   assert((await state()).wogOptions.length>=17,'Extra dwelling option advertised by native engine');
   const form=page.locator('.wog-options');await openNativeAccordion(page,'.wog-options',{mouse:desktop});
   const choice=form.locator(`input[data-wog-option="16"][value="${extraDwellingChoice}"]`).locator('..');
   await choice.scrollIntoViewIfNeeded();await choice[desktop?'click':'tap']();
   await wait(value=>goonkMobileState.wogOptions[16]===value,extraDwellingChoice);
  }
  if(monthlyChoice!==null){
   assert((await state()).wogOptions.length>=16,'Monthly visit option advertised by native engine');
   const form=page.locator('.wog-options');await openNativeAccordion(page,'.wog-options',{mouse:desktop});
   const choice=form.locator(`input[data-wog-option="15"][value="${monthlyChoice}"]`).locator('..');
   await choice.scrollIntoViewIfNeeded();await choice[desktop?'click':'tap']();
   await wait(value=>goonkMobileState.wogOptions[15]===value,monthlyChoice);
  }
  if(grailChoice!==null){
   assert((await state()).wogOptions.length>=15,'Grail option advertised by native engine');
   const form=page.locator('.wog-options');await openNativeAccordion(page,'.wog-options',{mouse:desktop});
   const choice=form.locator(`input[data-wog-option="14"][value="${grailChoice}"]`).locator('..');
   await choice.scrollIntoViewIfNeeded();await choice[desktop?'click':'tap']();
   await wait(value=>goonkMobileState.wogOptions[14]===value,grailChoice);
  }
  if(options.monthlyFixture||options.extraDwellingFixture||options.dwellingLevelFixture||options.replacementFixture||options.reroll?.startsWith('weekly-')){await command(109,2,0);await wait(()=>goonkMobileState.wogOptions[2]===0);}
  if(options.grailFixture||options.fortlessFixture){await command(109,3,0);await wait(()=>goonkMobileState.wogOptions[3]===0);}
  if(incomeAiPercent!==null){
   await selectLobbyIncome(page,1,incomeAiPercent,{mouse:desktop});
   await wait(value=>goonkMobileState.players?.find(p=>p.color===1)?.incomePercent===value,incomeAiPercent);
  }
  if(incomePercent!==null){
   if(process.env.INCOME_OLD_CONTROL==='1'){
    // Historical engines have no mobile income selector. This automated
    // control edits the existing native field; the new UX uses touch only.
    await page.evaluate(()=>Module._vcmiMobileEnable(2));await page.waitForTimeout(200);
    fs.writeFileSync(path.join(output,'old-native-lobby.png'),Buffer.from((await page.evaluate(()=>Module.canvas.toDataURL())).split(',')[1],'base64'));
    await page.evaluate(()=>Module._vcmiMobilePointer(500,520,1));await page.waitForTimeout(250);
    await page.evaluate(()=>Module._vcmiMobilePointer(132,166,1));await page.waitForTimeout(250);
    fs.writeFileSync(path.join(output,'old-native-handicap.png'),Buffer.from((await page.evaluate(()=>Module.canvas.toDataURL())).split(',')[1],'base64'));
    await page.evaluate(()=>Module._vcmiMobilePointer(610,288,1));await page.waitForTimeout(200);
    await page.evaluate(()=>{Module.canvas.style.setProperty('display','block','important');Module.canvas.style.setProperty('visibility','visible','important');Module.canvas.style.position='absolute';Module.canvas.style.left='-9999px';Module.canvas.tabIndex=0;Module.canvas.focus();});
    for(let i=0;i<3;++i)await page.keyboard.press('Backspace');await page.keyboard.type(String(incomePercent));await page.waitForTimeout(250);
    fs.writeFileSync(path.join(output,'old-native-edited.png'),Buffer.from((await page.evaluate(()=>Module.canvas.toDataURL())).split(',')[1],'base64'));
    await page.evaluate(()=>Module._vcmiMobilePointer(400,355,1));await page.waitForTimeout(400);
    await page.evaluate(()=>Module._vcmiMobileEnable(1));
   }else{
    await selectLobbyIncome(page,0,incomePercent,{mouse:desktop});
    await wait(value=>goonkMobileState.players?.find(p=>p.color===0)?.incomePercent===value,incomePercent);
   }
  }
  if(classic)await command(22);
  else if(desktop)await page.locator('[data-ui=begin]').click();
  else await page.locator('[data-ui=begin]').tap();
 }
 await wait(kind=>goonkMobileState.mode==='map'&&goonkMobileState.turn||kind&&goonkMobileState.mode==='dialog'&&(kind==='any'||goonkMobileState.dialogKind===kind),expectedDialog);
}

async function panel(){
 if(await page.locator('.mithril-panel').isHidden()){const action=await revealNativeAction(page,'button[data-mithril-open]',{mouse:usesMouse});await action[usesMouse?'click':'tap']();}
 await wait(()=>goonkMobileState.mithril);
 return (await state()).mithril;
}
async function buy(offer){
 const before=await panel();
 if(offer.kind===8)await selectNativeOption(page,`[data-mithril-terrain="${offer.id}"]`,offer.choice??0,{mouse:usesMouse});
 await page.locator(`[data-mithril-buy="${offer.id}"][data-mithril-choice="${offer.choice||0}"]`)[usesMouse?'click':'tap']();
 if(offer.kind===6){
  await wait(amount=>goonkMobileState.resources[7]===amount,before.amount-offer.cost);
  await page.locator('.mithril-panel').waitFor({state:'hidden'});return;
 }
 await wait(revision=>goonkMobileState.mithril?.revision>revision,before.revision);
 assert.equal((await state()).mithril.amount,before.amount-offer.cost);
}
async function nextDay(){
 if(await page.locator('.mithril-panel').isVisible())await page.locator('[data-mithril-close]')[usesMouse?'click':'tap']();
 const old=(await state()).day;await command(3);
 for(let i=0;i<600;++i){
  const current=await state();
  if(current.mode==='map'&&current.turn&&current.day>old)return;
  if(current.mode==='dialog')await command(1);
  await page.waitForTimeout(100);
 }
 throw Error('Next day did not start');
}
async function walk(dx,dy=0){
 await command(6);await page.waitForTimeout(150);
 const point=await page.evaluate(({dx,dy})=>{const v=goonkMobileState.mapOverview.view;return{x:v.x+v.w/2+32*dx,y:v.y+v.h/2+32*dy};},{dx,dy});
 await page.evaluate(p=>Module._vcmiMobilePointer(p.x,p.y,1),point);await wait(()=>goonkMobileState.hasPath);await command(2);
 for(let i=0;i<400;++i){const s=await state();if(s.mode==='recruit')return s;if(s.mode==='dialog'){await command(1);await wait(old=>goonkMobileState.windowToken!==old.token||goonkMobileState.mode!=='dialog'||goonkMobileState.dialogPresentation?.lines?.join(' ')!==old.text,{token:s.windowToken,text:s.dialogPresentation?.lines?.join(' ')});}else if(i>3&&s.mode==='map'&&!s.hasPath&&!s.heroMoving)return s;await page.waitForTimeout(100);}
 throw Error('Site visit did not finish');
}
async function recruitmentStock(){
 for(;;){
  await wait(()=>['recruit','dialog'].includes(goonkMobileState.mode));
  const current=await state();
  if(current.mode==='recruit')break;
  await command(1);
  await wait(old=>goonkMobileState.mode!=='dialog'||goonkMobileState.windowToken!==old.token||goonkMobileState.dialogPresentation?.lines?.join(' ')!==old.text,{token:current.windowToken,text:current.dialogPresentation?.lines?.join(' ')});
 }
 await wait(()=>goonkMobileState.mode==='recruit'&&goonkMobileState.previewUnits?.length);
 const choices=[...new Map((await state()).previewUnits.map(row=>[row.key,row])).values()],stock={};
 for(const unit of choices){
  const p=unit.preview;await page.evaluate(p=>Module._vcmiMobilePointer(p.x+p.w/2,p.y+p.h/2,1),p);
  await wait(key=>goonkMobileState.recruitUnit?.key===key,unit.key);stock[unit.key]=(await state()).recruitUnit.count;
 }
 return stock;
}
try{
 if(process.env.CASES?.startsWith('creature-prices')){
  const {runCreaturePrices}=await import('./wog-creature-prices-cases.mjs');
  await runCreaturePrices({boot,state,command,wait,page:()=>page,report,output,readCompletedNativeSave});
 }else if(process.env.CASES?.startsWith('creature-cost-alias')){
  const {runCreatureCostAlias}=await import('./wog-creature-cost-alias-cases.mjs');
  await runCreatureCostAlias({boot,state,command,wait,page:()=>page,report,output,readCompletedNativeSave});
 }else if(process.env.CASES==='income-ai'){
  const {runIncomeAi}=await import('./wog-income-ai-cases.mjs');
  await runIncomeAi({boot,state,command,wait,page:()=>page,report,output});
 }else if(process.env.CASES?.startsWith('income-order')){
  const {runIncomeOrder}=await import('./wog-mithril-income-order-cases.mjs');
  await runIncomeOrder({boot,panel,state,command,wait,page:()=>page,output,report,readCompletedNativeSave});
 }else if(process.env.CASES?.startsWith('site-tiles')){
  const {runSiteTiles}=await import('./wog-mithril-site-tiles-cases.mjs');
  await runSiteTiles({boot,panel,buy,state,command,wait,walk,page:()=>page,output,report,readCompletedNativeSave});
 }else if(process.env.CASES?.startsWith('mine-tiles')){
  const {runMineTiles}=await import('./wog-mithril-mine-tiles-cases.mjs');
  await runMineTiles({boot,panel,buy,state,command,wait,page:()=>page,output,report,readCompletedNativeSave});
 }else if(process.env.CASES?.startsWith('fortless')){
  const {runFortlessTowns}=await import('./wog-map-fortless-cases.mjs');
  await runFortlessTowns({boot,state,command,wait,page:()=>page,output,report,readCompletedNativeSave});
 }
 if(process.env.CASES?.startsWith('live-levels')){
  const {runMithrilLiveLevels}=await import('./wog-mithril-live-levels-cases.mjs');
  await runMithrilLiveLevels({boot,state,command,wait,walk,panel,buy,page:()=>page,output,report,readCompletedNativeSave});
 }
 if(process.env.CASES?.startsWith('display-')){
  const {runMithrilDisplay}=await import('./wog-mithril-display-cases.mjs');
  await runMithrilDisplay({boot,state,command,wait,panel,page:()=>page,output,report,readCompletedNativeSave});
 }
 if(process.env.CASES?.startsWith('dwelling-levels')){
  const {runMithrilDwellingLevels}=await import('./wog-mithril-dwelling-levels-cases.mjs');
  await runMithrilDwellingLevels({boot,state,command,wait,walk,panel,buy,page:()=>page,output,report,readCompletedNativeSave});
 }
 if(process.env.CASES?.startsWith('inverted-speeds')){
  const {runInvertedSpeeds}=await import('./wog-map-inverted-speeds-cases.mjs');
  await runInvertedSpeeds({boot,state,command,wait,page:()=>page,output,report,readCompletedNativeSave});
 }
 if(process.env.CASES?.startsWith('grounded-fliers')){
  const {runGroundedFliers}=await import('./wog-map-grounded-fliers-cases.mjs');
  await runGroundedFliers({boot,state,command,wait,page:()=>page,output,report,readCompletedNativeSave});
 }
 if(process.env.CASES?.startsWith('extra-dwellings')){
  const {runExtraDwellings}=await import('./wog-map-extra-dwellings-cases.mjs');
  await runExtraDwellings({boot,state,command,wait,walk,nextDay,recruitmentStock,page:()=>page,output,report,readCompletedNativeSave});
 }
 if(process.env.CASES?.startsWith('monthly')){
  const {runMonthlyVisits}=await import('./wog-map-monthly-visits-cases.mjs');
  await runMonthlyVisits({boot,state,command,wait,walk,nextDay,page:()=>page,output,report,readCompletedNativeSave});
 }
 if(process.env.CASES?.startsWith('grails')){
  const {runMapGrails}=await import('./wog-map-grails-cases.mjs');
  await runMapGrails({boot,state,command,wait,page:()=>page,output,report,readCompletedNativeSave});
 }
 if(process.env.CASES?.startsWith('source-option')){
  const {runMithrilSourceOption}=await import('./wog-mithril-source-option-cases.mjs');
  await runMithrilSourceOption({boot,panel,buy,state,command,wait,page:()=>page,output,report,readCompletedNativeSave});
 }
 if(['options','options-desktop','options-legacy-producer','options-legacy-consumer'].includes(process.env.CASES)){
  const {runMithrilOptions}=await import('./wog-mithril-options-cases.mjs');
  await runMithrilOptions({boot,panel,buy,state,command,wait,page:()=>page,output,report,readCompletedNativeSave});
 }
 if(process.env.CASES==='desktop'){
  await boot();let data=await panel();const before=data.amount;
  await buy(data.offers.find(row=>row.kind===0&&row.cost===7));
  data=await panel();await buy(data.offers.find(row=>row.kind===8&&row.choice===8));
  assert.equal((await state()).mithril.amount,before-10);
  assert.equal(await page.locator('[data-mithril-terrain]').inputValue(),'8');
  for(const viewport of [{width:1440,height:900},{width:1280,height:720}]){
   await page.setViewportSize(viewport);
   const layout=await page.locator('.mithril-panel').evaluate(node=>{const content=node.querySelector('.mithril-content'),header=node.querySelector('header');return{width:node.clientWidth,scrollWidth:node.scrollWidth,right:header.getBoundingClientRect().left>=content.getBoundingClientRect().right-1,closes:node.querySelectorAll('[data-mithril-close]').length};});
   assert(layout.right&&layout.closes===1&&layout.scrollWidth<=layout.width+1,JSON.stringify(layout));
  }
  await page.screenshot({path:path.join(output,'mithril-desktop.png')});
  await page.locator('[data-mithril-close]').click();assert(await page.locator('.mithril-panel').isHidden());
  report.scenarios.push('desktop-mouse-purchases-terrain-picker-and-close-without-touch-or-keyboard');
  report.scenarios.push('desktop-1280-and-1440-layout-retains-right-command-column');await page.close();
 }
 if(process.env.CASES==='classic'){
  const {runMithrilClassic}=await import('./wog-mithril-classic-native-cases.mjs');
  await runMithrilClassic({boot,state,command,wait,page:()=>page,report,output});
 }
 if(process.env.CASES==='legacy-sites'){
  const {runLegacySites}=await import('./wog-mithril-legacy-native-cases.mjs');
  await runLegacySites({boot,panel,nextDay,state,command,wait,page:()=>page,report});
 }
 if(process.env.CASES==='module-save'){
  const {runFrozenModule}=await import('./wog-mithril-legacy-native-cases.mjs');
  await runFrozenModule({boot,state,command,readCompletedNativeSave,page:()=>page,report});
 }
 if(process.env.CASES==='university-ai'){
  const {runMithrilAi}=await import('./wog-mithril-ai-native-cases.mjs');
  await runMithrilAi({boot,walk,panel,buy,state,command,wait,page:()=>page,report,output});
 }
 if(process.env.CASES==='rng-isolation'){
  const {runRandomIsolation}=await import('./wog-mithril-random-isolation-native-cases.mjs');
  await runRandomIsolation({boot,walk,panel,buy,nextDay,state,command,readCompletedNativeSave,page:()=>page,report,output});
 }
 if(process.env.CASES==='creature-rules'){
  const {runCreatureRules}=await import('./wog-map-creature-native-cases.mjs');
  await runCreatureRules({boot,state,command,wait,readCompletedNativeSave,page:()=>page,report,output});
 }
 if(process.env.CASES==='double-movement'){
  const enabled=!process.env.MOVEMENT_DISABLED,water=!!process.env.MOVEMENT_WATER;
  await boot({enabled:false,doubleMovement:enabled,movementWater:water});
  let hero=(await state()).heroes[0];const limit=(water?1500:2000)*(enabled?2:1);assert.equal(hero.movementLimit,limit);assert.equal(hero.movement,limit);
  await walk(1);hero=(await state()).heroes[0];assert.equal(hero.movement,limit-100);assert.equal(hero.movementLimit,limit);
  await nextDay();hero=(await state()).heroes[0];assert.equal(hero.movement,limit);assert.equal(hero.movementLimit,limit);
  if(process.env.MOVEMENT_SAVE){
   await walk(-1);const save=[...await readCompletedNativeSave(page,command,{tag:828})];await page.close();await boot({save,enabled:false,doubleMovement:false});
   hero=(await state()).heroes[0];assert.equal(hero.movement,limit-100);assert.equal(hero.movementLimit,limit);await nextDay();assert.equal((await state()).heroes[0].movement,limit);
   report.scenarios.push('map-rule-121-budget-and-setting-survive-save-and-global-config-change');
  }
  if(process.env.MOVEMENT_RECRUIT){
   const previous=(await state()).heroes.map(hero=>hero.id);await command(5,0);await wait(()=>goonkMobileState.mode==='town');const tavern=(await state()).buildings.find(building=>building.key.endsWith(':tavern'));assert(tavern?.built);await command(39,tavern.id);await wait(()=>goonkMobileState.tavernHeroes&&goonkMobileState.tavern?.canRecruit);
   const candidate=(await state()).tavernHeroes['0'];assert(candidate);await command(86,0,candidate.id);
   await wait(count=>goonkMobileState.heroes?.length>count,previous.length);const recruit=(await state()).heroes.find(hero=>!previous.includes(hero.id));assert(recruit);
   assert.equal(recruit.movement,recruit.movementLimit,JSON.stringify(recruit));assert(recruit.movementLimit>=3000,JSON.stringify(recruit));
   report.scenarios.push('map-rule-121-newly-hired-hero-starts-with-full-doubled-budget');
  }
  report.scenarios.push(enabled?(water?'map-rule-121-doubles-daily-sailing-budget-with-normal-sailing-cost':'map-rule-121-doubles-daily-budget-with-normal-walking-cost'):(water?'map-rule-121-disabled-preserves-normal-sailing':'map-rule-121-disabled-preserves-normal-movement'));await page.close();
 }
 if(process.env.CASES==='multiple-capitols'||process.env.CASES==='multiple-capitols-capture'){
  const enabled=!process.env.CAPITOL_DISABLED,capturing=process.env.CASES==='multiple-capitols-capture';
  await boot({enabled:false,capitolFixture:true,capitolCapture:capturing,multipleCapitols:enabled,goldFunds:20000});
  if(process.env.CAPITOL_SAVE){const save=[...await readCompletedNativeSave(page,command,{tag:826})];await page.close();await boot({save,enabled:false,multipleCapitols:false});}
  if(capturing){
   await command(6);await page.waitForTimeout(150);const point=await page.evaluate(()=>{const v=goonkMobileState.mapOverview.view;return{x:v.x+v.w/2+96,y:v.y+v.h/2+32};});
   await page.evaluate(p=>Module._vcmiMobilePointer(p.x,p.y,1),point);await wait(()=>goonkMobileState.hasPath);await command(2);
   for(let i=0;i<300;++i){const data=await state();if(data.towns?.some(row=>row.name.endsWith('Second Capitol')))break;if(data.mode==='dialog')await command(1);await page.waitForTimeout(100);}
  }
  const town=(await state()).towns.find(row=>row.name.endsWith('Second Capitol'));assert(town,JSON.stringify((await state()).towns));
  if((await state()).mode!=='town')await command(5,town.index);await wait(()=>goonkMobileState.mode==='town');
  if(capturing){const cap=(await state()).buildings.find(row=>row.key.endsWith(':capitol'));assert.equal(cap?.built,enabled,JSON.stringify(cap));report.scenarios.push(enabled?'map-rule-124-preserves-captured-capitol':'map-rule-124-disabled-removes-second-captured-capitol');await page.close();}
  else{
  const building=(await state()).buildings.find(row=>row.key.endsWith(':capitol'));assert(building&&!building.built,JSON.stringify(building));
  fs.writeFileSync(path.join(output,'capitol-before.json'),JSON.stringify({town,building},null,2));
  const before=(await state()).resources[6];await command(8,building.id);
  if(enabled){await wait(()=>goonkMobileState.buildings.some(row=>row.key.endsWith(':capitol')&&row.built));assert.equal((await state()).resources[6],before-10000);}
  else{await page.waitForTimeout(500);assert(!(await state()).buildings.find(row=>row.key.endsWith(':capitol')).built);assert.equal((await state()).resources[6],before);}
  report.scenarios.push(enabled?'map-rule-124-allows-second-capitol-with-normal-cost':'map-rule-124-disabled-preserves-single-capitol-limit');
  if(process.env.CAPITOL_SAVE)report.scenarios.push('map-rule-124-survives-save-and-global-config-change');
  await page.close();}
 }
 if(process.env.CASES?.startsWith('daily-plains')){
  const ownerCase=process.env.CASES==='daily-plains-owner',ownerAfter=!!process.env.PLAINS_OWNER_AFTER;
  const firstDay=process.env.CASES==='daily-plains-day1',block=ownerCase?'water':process.env.PLAINS_BLOCK||'',enabled=process.env.CASES!=='daily-plains-standalone';
  await boot({enabled,dailyPlains:true,plainsFight:true,plainsBlock:block,bluePlainsOwner:ownerCase});let data;
  if(enabled){data=await panel();assert(!data.offers.some(row=>row.kind===8));const amount=data.amount;await command(1200,0,7,data.revision);await page.waitForTimeout(200);assert.equal((await state()).mithril.amount,amount);}
  if(!firstDay){await nextDay();if(enabled)await panel();assert.equal((await state()).day,2);}
  if(ownerCase&&ownerAfter){await nextDay();assert.equal((await state()).day,3);}
  if(await page.locator('.mithril-panel').isVisible())await page.locator('[data-mithril-close]').tap();
  if(process.env.PLAINS_SAVE){const save=[...await readCompletedNativeSave(page,command,{tag:822})];await page.close();await boot({save,dailyPlains:false});data=await panel();assert(!data.offers.some(row=>row.kind===8));await page.locator('[data-mithril-close]').tap();}
  await command(6);await page.waitForTimeout(150);const point=await page.evaluate(()=>{const v=goonkMobileState.mapOverview.view;return{x:v.x+v.w/2+32,y:v.y+v.h/2};});
  await page.evaluate(p=>Module._vcmiMobilePointer(p.x,p.y,1),point);await wait(()=>goonkMobileState.hasPath);await command(2);await wait(()=>goonkMobileState.mode==='battle');await command(15);await wait(()=>goonkMobileState.canAct);
  await command(14,0);await wait(()=>goonkMobileState.mode==='spellbook');const book=(await state()).spellbook;
  for(const id of [41,43,53,54]){const spell=book.spells.find(row=>row.id===id);assert(spell);assert.equal(spell.target==='none',ownerCase?ownerAfter:!firstDay&&!block,'Expert mass cast for spell '+id);}
  report.scenarios.push(ownerCase?(ownerAfter?'daily-magic-plains-appear-after-enemy-owner-turn':'daily-magic-plains-wait-for-enemy-owner-turn'):firstDay?'daily-magic-plains-do-not-appear-on-first-day':block?'daily-magic-plains-skip-'+block:'daily-magic-plains-grant-four-expert-schools-in-field-battle');
  if(enabled)report.scenarios.push('daily-magic-plains-block-town-mithril-purchases');
  else report.scenarios.push('daily-magic-plains-work-without-mithril-module');
  if(process.env.PLAINS_SAVE)report.scenarios.push('daily-magic-plains-setting-and-patches-survive-native-save-reload');await page.close();
 }
 if(process.env.CASES==='shrine-rng'||process.env.CASES==='hut-rng'){
  const hut=process.env.CASES==='hut-rng',label=hut?'hut':'shrine';
  const skillNames=['Pathfinding','Archery','Logistics','Scouting','Diplomacy','Navigation','Leadership','Wisdom','Mysticism','Luck','Ballistics','Eagle Eye','Necromancy','Estates','Fire Magic','Air Magic','Water Magic','Earth Magic','Scholar','Tactics','Artillery','Learning','Offense','Armorer','Intelligence','Sorcery','Resistance','First Aid'];
  const reference=JSON.parse(fs.readFileSync('tests/fixtures/era-gameplay/mithril-random-reference.json','utf8'))[hut?'hutSequence':'shrineSequence'];
  await boot({reroll:hut?'hut-rng':'rng'});await walk(2);const observed=[];let previous=reference.initial;
  for(let roll=0;roll<reference.draws;++roll){
   const shrine=(await panel()).offers.find(row=>row.kind===(hut?5:4));assert(shrine);if(roll===0)assert.equal(shrine.current,hut?'Offense':'Bless');await buy(shrine);
   const name=(await state()).mithril.offers.find(row=>row.id===shrine.id).current;
   const chosen=hut?skillNames.indexOf(name):{Bless:41,Haste:53,Slow:54}[name];assert(chosen!==undefined&&chosen>=0,name);assert.notEqual(chosen,previous);assert(reference.eligible.includes(chosen));observed.push(chosen);previous=chosen;
   if(roll===15){await page.locator('[data-mithril-close]').tap();const save=[...await readCompletedNativeSave(page,command,{tag:821})];fs.writeFileSync(path.join(output,'sequence-save.vsgm1'),Buffer.from(save));await page.close();await boot({save});}
  }
  assert(reference.vectors.some(row=>JSON.stringify(row[hut?'skills':'spells'])===JSON.stringify(observed)),JSON.stringify(observed));
  report.scenarios.push(label+'-32-rerolls-match-compiled-pascal-and-coordinate-seed');
  report.scenarios.push(label+'-rerolls-exclude-current-and-map-banned-offerings');
  report.scenarios.push(label+'-source-random-sequence-continues-after-native-save-reload');await page.close();
 }
 if(process.env.CASES==='weekly-mines'){
  await boot({weeklyMines:true,changingMine:true});let data=await panel();
  const gold=data.offers.find(row=>row.id===3),ore=data.offers.find(row=>row.id===4);assert(gold&&ore);
  assert.equal(gold.cost,5);assert.equal(ore.cost,1);assert(gold.protection&&ore.protection);assert.equal(gold.dailyIncome,1000);
  assert.equal(data.offers.find(row=>row.x===15&&row.y===11).dailyIncome,123);await buy(ore);
  assert.equal((await state()).mithril.offers.find(row=>row.id===ore.id).dailyIncome,2);
  await nextDay();await panel();assert.equal((await state()).mithril.offers.find(row=>row.id===ore.id).days,6);
  await page.locator('[data-mithril-close]').tap();let save=[...await readCompletedNativeSave(page,command,{tag:819})];await page.close();
  await boot({save,weeklyMines:false,changingMine:true});data=await panel();assert(data.offers.find(row=>row.id===ore.id).active);assert(data.offers.find(row=>row.id===gold.id).protection);
  report.scenarios.push('weekly-mine-rule-and-protection-frozen-in-native-save');
  for(let day=3;day<=7;++day){await nextDay();await panel();assert.equal((await state()).day,day);}
  await buy((await state()).mithril.offers.find(row=>row.id===gold.id));
  assert.equal((await state()).mithril.offers.find(row=>row.id===gold.id).days,1);
  await nextDay();data=await panel();assert.equal((await state()).day,8);
  for(const previous of [gold,ore]){const mine=data.offers.find(row=>row.id===previous.id);assert(mine&&!mine.active);assert.equal(mine.resource,previous.resource);assert.equal(mine.dailyIncome,previous.dailyIncome);}
  report.scenarios.push('mithril-protects-mines-until-next-monday-without-doubling-income');
  const changed=data.offers.find(row=>row.x===15&&row.y===11);assert(changed);assert([1,3,5].includes(changed.cost));assert.equal(changed.dailyIncome,changed.cost===5?1000:changed.cost===1?2:1);
  report.scenarios.push('weekly-mine-reroll-replicates-resource-and-resets-standard-production');
  await page.locator('[data-mithril-close]').tap();save=[...await readCompletedNativeSave(page,command,{tag:820})];await page.close();
  await boot({save,weeklyMines:false,changingMine:true});data=await panel();const restored=data.offers.find(row=>row.id===changed.id);assert.equal(restored.resource,changed.resource);assert.equal(restored.dailyIncome,changed.dailyIncome);
  report.scenarios.push('changed-mine-resource-and-production-survive-native-save-reload');await page.close();
 }
 if(process.env.CASES?.startsWith('siege')){
  const choice=Number(process.env.SIEGE_CHOICE||0);await boot({siege:true});
  if(process.env.SIEGE_PREVIOUS!==undefined){const prior=(await panel()).offers.find(row=>row.kind===8&&row.choice===Number(process.env.SIEGE_PREVIOUS));assert(prior);await buy(prior);}
  const town=(await panel()).offers.find(row=>row.kind===8&&row.choice===choice);assert(town);await buy(town);await page.locator('[data-mithril-close]').tap();
  if(process.env.SIEGE_SAVE){const save=[...await readCompletedNativeSave(page,command,{tag:818})];await page.close();await boot({save});}
  await command(3);
  for(let i=0;i<600;++i){const s=await state();if(s.mode==='battle'){await command(15);if(s.canAct)break;}else if(s.mode==='dialog')await command(1);await page.waitForTimeout(100);}
  await wait(()=>goonkMobileState.mode==='battle'&&goonkMobileState.canAct);
  const units=(await state()).battleUnits;assert(units.some(row=>row.enemy&&row.key==='core:catapult'),'The terrain effects must be tested in an actual siege');fs.writeFileSync(path.join(output,'siege-units.json'),JSON.stringify(units,null,2));
  const own=key=>units.find(row=>!row.enemy&&row.key==='core:'+key);
  if(choice===0){assert.equal(own('pikeman').morale,own('nomad').morale+1);assert.equal(own('troglodyte').morale,own('nomad').morale-1);}
  else if(choice===1){assert.equal(own('nomad').luck,own('pikeman').luck+2);if(process.env.SIEGE_PREVIOUS!==undefined){assert.equal(own('pikeman').morale,own('nomad').morale);assert.equal(own('troglodyte').morale,own('nomad').morale);}}
  else if(choice===2){assert.equal(own('pikeman').morale,own('nomad').morale-1);assert.equal(own('troglodyte').morale,own('nomad').morale+1);}
  else{
   await command(14,0);await wait(()=>goonkMobileState.mode==='spellbook');const book=(await state()).spellbook;
   fs.writeFileSync(path.join(output,'siege-spells.json'),JSON.stringify(book,null,2));
   const spell=id=>book.spells.find(row=>row.id===id);
   if(choice===3)assert.equal(spell(43).target,'none'); // Bloodlust: Fire expert mass cast
   if(choice===4)assert.equal(spell(41).target,'none'); // Bless: Water expert mass cast
   if(choice===5)assert.equal(spell(53).target,'none'); // Haste: Air expert mass cast
   if(choice===6)assert.equal(spell(54).target,'none'); // Slow: Earth expert mass cast
   if(choice===7)for(const id of [43,41,53,54])assert.equal(spell(id).target,'none');
   if(choice===8){assert(!spell(24)?.enabled);assert(spell(43).enabled);assert(units.every(row=>row.morale===0&&row.luck===0));}
  }
  report.scenarios.push('town-siege-terrain-choice-'+choice+(process.env.SIEGE_PREVIOUS===undefined?'':'-replaces-'+process.env.SIEGE_PREVIOUS)+(process.env.SIEGE_SAVE?'-after-native-save-reload':''));await page.close();
 }
 if(!process.env.CASES||process.env.CASES==='sites'){
 await boot({henchmen:true});let data=await panel();
 assert.equal(data.amount,100);
 fs.writeFileSync(path.join(output,'offers-initial.json'),JSON.stringify(data,null,2));
 const gold=data.offers.find(row=>row.kind===0&&row.cost===7);assert(gold);
 const ore=data.offers.find(row=>row.kind===0&&row.cost===4);assert(ore);
 assert.equal(data.offers.filter(row=>row.kind===0).length,2);
 assert.equal(gold.dailyIncome,1000);await buy(gold);
 let current=(await state()).mithril.offers.find(row=>row.id===gold.id);
 assert(current.active&&current.days===7&&current.dailyIncome===2000);
 // A stale request must not charge twice or extend the same improvement.
 const amount=(await state()).mithril.amount;
 await command(1200,ore.id,0,data.revision);await page.waitForTimeout(300);
 assert.equal((await state()).mithril.amount,amount);
 await command(1200,5,0,(await state()).mithril.revision);await page.waitForTimeout(300);
 assert.equal((await state()).mithril.amount,amount);
 report.scenarios.push('owned-mine-double-income-payment-and-stale-request');
 await page.locator('[data-mithril-close]').tap();await (await revealNativeAction(page,'[data-ui=heroes]')).tap();
 await wait(()=>goonkMobileState.heroWindow?.henchman);
 await selectHeroTab(page,'henchman');
 await page.locator('[data-henchman-slot="0"]').tap();await wait(()=>goonkMobileState.heroWindow?.henchman?.unit?.key==='core:archangel');
 await command(63);await wait(()=>goonkMobileState.mode==='map');await panel();
 assert.equal((await state()).mithril.amount,amount);
 report.scenarios.push('companion-and-mithril-transactions-coexist');
 data=(await state()).mithril;
 const dwelling=data.offers.find(row=>row.kind===1&&row.cost===1);assert(dwelling,JSON.stringify(data));
 assert(/halberd/i.test(dwelling.upgrade));await buy(dwelling);
 assert(!(await state()).mithril.offers.some(row=>row.id===dwelling.id&&row.cost===1));
 report.scenarios.push('native-dwelling-upgrade-preserves-stock');
 const mill=(await state()).mithril.offers.find(row=>row.kind===2);assert(mill);await buy(mill);
 assert((await state()).mithril.offers.some(row=>row.id===mill.id&&row.active));
 report.scenarios.push('nearby-weekly-site-payment');
 const university=(await state()).mithril.offers.find(row=>row.kind===3&&!row.active);assert(university);await buy(university);
 assert((await state()).mithril.offers.some(row=>row.id===university.id&&row.active));
 report.scenarios.push('advanced-university-payment');
 const shipyard=(await state()).mithril.offers.find(row=>row.kind===7);assert(shipyard);await buy(shipyard);
 assert(!(await state()).mithril.offers.some(row=>row.id===shipyard.id));
 report.scenarios.push('owned-shipyard-creates-lighthouse');
 const town=(await state()).mithril.offers.find(row=>row.kind===8&&row.choice===7);assert(town);await buy(town);
 report.scenarios.push('town-magical-terrain-payment');
 const portal=(await state()).mithril.offers.find(row=>row.kind===6);assert(portal);
 const exitPixel=()=>page.evaluate(()=>{const canvas=window.goonkMinimapAtlas;return [...canvas.getContext('2d').getImageData(Math.floor(16.5*canvas.width/36),Math.floor(16.5*canvas.height/36),1,1).data].slice(0,3);});
 assert.deepEqual(await exitPixel(),[0,0,0]);const originalViewport=(await state()).mapOverview.viewport;await buy(portal);
 await wait(view=>goonkMobileState.mapOverview?.viewport?.x>view.x+4,originalViewport);
 await wait(()=>{const canvas=window.goonkMinimapAtlas;return [...canvas.getContext('2d').getImageData(Math.floor(16.5*canvas.width/36),Math.floor(16.5*canvas.height/36),1,1).data].slice(0,3).some(v=>v>0);});
 report.scenarios.push('monolith-exit-fog-revealed');
 await wait(point=>{const view=goonkMobileState.mapOverview?.viewport;return view&&Math.abs(view.x+view.w/2-point.x)<=2&&Math.abs(view.y+view.h/2-point.y)<=2;},portal);
 report.scenarios.push('monolith-camera-shows-exit-and-returns-to-selected-entrance');await panel();
 assert.equal(await page.locator('[data-mithril-terrain]').count(),1);
 assert.equal(await page.locator('[data-mithril-terrain] option').count(),9);
 assert.equal(await page.locator('[data-mithril-terrain]').inputValue(),'7');
 report.scenarios.push('mobile-town-one-card-nine-terrain-picker-retains-chosen-option');
 const touch=await page.context().newCDPSession(page);
 for(const viewport of [{width:390,height:844},{width:844,height:390},{width:568,height:320},{width:1024,height:768}]){
  await page.setViewportSize(viewport);
  const layout=await page.locator('.mithril-panel').evaluate(node=>({width:node.clientWidth,scrollWidth:node.scrollWidth,closes:node.querySelectorAll('[data-mithril-close]').length,scroll:getComputedStyle(node.querySelector('.mithril-content')).overflowY,small:[...node.querySelectorAll('button,select,[role=combobox]')].some(button=>{const box=button.getBoundingClientRect();return box.width>0&&box.height>0&&(box.width<48||box.height<48);})}));
  assert(layout.closes===1&&!layout.small&&layout.scrollWidth<=layout.width+1&&['auto','scroll'].includes(layout.scroll),JSON.stringify(layout));
  const content=page.locator('.mithril-content');await content.evaluate(node=>{node.scrollTop=0;});
  const box=await content.boundingBox();assert(box&&box.height>100);
  const x=box.x+Math.min(box.width/2,100),start=box.y+box.height-35,end=box.y+35;
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:start}]});
  for(let step=1;step<=6;++step){await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:start+(end-start)*step/6}]});await page.waitForTimeout(40);}
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await wait(()=>document.querySelector('.mithril-content').scrollTop>20);
 }
 await touch.detach();
 await page.locator('.mithril-content').evaluate(node=>{node.scrollTop=0;});
 await page.screenshot({path:path.join(output,'mithril-sites.png')});
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(output,'mithril-phone.png')});
 report.scenarios.push('phone-and-ipad-scrollable-layout');
 report.scenarios.push('phone-and-ipad-real-touch-vertical-scroll-without-keyboard');
 await page.locator('[data-mithril-close]').tap();
 const saved=await readCompletedNativeSave(page,command,{tag:917});
 if(process.env.MITHRIL_EXPORT_SAVE)fs.writeFileSync(process.env.MITHRIL_EXPORT_SAVE,Buffer.from(saved));
 await page.close();await boot({save:[...saved],henchmen:true});
 await (await revealNativeAction(page,'[data-ui=heroes]')).tap();await wait(()=>goonkMobileState.heroWindow?.henchman?.unit);
 assert.equal((await state()).heroWindow.henchman.unit.key,'core:archangel');assert((await state()).heroWindow.henchman.alive);
 await command(63);await wait(()=>goonkMobileState.mode==='map');data=await panel();
 report.scenarios.push('companion-and-mithril-restored-from-same-save');
 assert(data.offers.some(row=>row.id===gold.id&&row.active&&row.days===7&&row.dailyIncome===2000));
 report.scenarios.push('native-save-reload');
 for(let day=2;day<=8;++day){await nextDay();data=await panel();assert.equal((await state()).day,day);const mine=data.offers.find(row=>row.id===gold.id);assert(mine);assert.equal(mine.active,day<8);assert.equal(mine.dailyIncome,day<8?2000:1000);}
 report.scenarios.push('mine-expires-after-seven-income-periods');
 await page.close();await boot({enabled:false});assert.equal(await page.locator('button[data-mithril-open]').isVisible(),false);
 report.scenarios.push('disabled-module-baseline');
 await page.close();await boot({funds:0});data=await panel();assert.equal(data.amount,0);
 assert(data.offers.every(row=>!row.available));await command(1200,0,7,data.revision);await page.waitForTimeout(300);
 assert.equal((await state()).mithril.amount,0);assert.equal((await state()).mithril.revision,data.revision);
 report.scenarios.push('insufficient-mithril-rejected-by-server');await page.close();
 }
 if(process.env.CASES?.startsWith('mithril-replacement-legacy')){
  const {runReplacementLegacy}=await import('./wog-mithril-replacement-cases.mjs');
  await runReplacementLegacy({boot,walk,state,page:()=>page,report,output,
   save:()=>readCompletedNativeSave(page,command,{tag:932})});
 }
 else if(process.env.CASES?.startsWith('mithril-replacement')){
  const {runMithrilResourceReplacement}=await import('./wog-mithril-replacement-cases.mjs');
  await runMithrilResourceReplacement({boot,walk,nextDay,state,command,wait,page:()=>page,report,output,
   save:()=>readCompletedNativeSave(page,command,{tag:933})});
 }
 if(process.env.CASES==='weekly-windmill-upgrade'){
  const {runWindmillWeeklyUpgrade}=await import('./wog-mithril-weekly-cases.mjs');
  await runWindmillWeeklyUpgrade({boot,panel,buy,walk,nextDay,state,page:()=>page,report,output,
   save:()=>readCompletedNativeSave(page,command,{tag:934})});
 }
 if(process.env.CASES==='weekly-source-option'){
  const {runWeeklySourceOption}=await import('./wog-mithril-weekly-cases.mjs');
  await runWeeklySourceOption({boot,state,command,wait,page:()=>page,report,output,
   save:()=>readCompletedNativeSave(page,command,{tag:935})});
 }
 if(process.env.CASES?.startsWith('weekly-legacy')){
  const {runLegacyWeeklyWheel}=await import('./wog-mithril-weekly-cases.mjs');
  await runLegacyWeeklyWheel({boot,panel,buy,walk,nextDay,state,command,wait,page:()=>page,report,output,
   save:()=>readCompletedNativeSave(page,command,{tag:936})});
 }
 if(process.env.CASES==='weekly-source-seeds'){
  const {runWeeklySourceSeeds}=await import('./wog-mithril-weekly-cases.mjs');
  await runWeeklySourceSeeds({boot,walk,state,page:()=>page,report});
 }
 if(process.env.CASES?.startsWith('weekly-mithril')){
  const {runWeeklyMithril}=await import('./wog-mithril-weekly-cases.mjs');
  await runWeeklyMithril({boot,panel,buy,walk,nextDay,state,command,wait,page:()=>page,report,output,
   save:()=>readCompletedNativeSave(page,command,{tag:937})});
 }
 if(!process.env.CASES||process.env.CASES==='payout'){
  const rewards=[];
  for(const enhanced of [false,true]){
   await boot({reroll:'payout'});const data=await panel(),wheel=data.offers.find(row=>row.id===7&&row.kind===2);assert(wheel);
   if(enhanced)await buy(wheel);await page.locator('[data-mithril-close]').tap();
   let gold=(await state()).resources[6];await walk(1);const first=(await state()).resources[6]-gold;assert(first>0);
   for(let day=2;day<=8;++day){await panel();await nextDay();}
   await walk(-1);gold=(await state()).resources[6];await walk(1);const second=(await state()).resources[6]-gold;assert(second>0);
   rewards.push({first,second});await page.close();
  }
  assert.equal(rewards[1].first,rewards[0].first);assert.equal(rewards[1].second,2*rewards[0].second);
  report.scenarios.push('waterwheel-purchase-preserves-current-stock-and-doubles-next-week');
 }
 if(!process.env.CASES||process.env.CASES==='conflux'){
  await boot({reroll:'conflux'});assert.equal((await walk(1)).mode,'recruit');
  const before=await recruitmentStock();assert.equal(Object.keys(before).length,4);await command(33);await wait(()=>goonkMobileState.mode==='map');
  const conflux=(await panel()).offers.find(row=>row.id===7&&row.kind===1);assert(conflux);assert.equal(conflux.cost,4);assert.equal(conflux.upgrades.length,4);await buy(conflux);await page.locator('[data-mithril-close]').tap();
  await walk(-1);assert.equal((await walk(1)).mode,'recruit');const after=await recruitmentStock();
  for(const [base,upgrade] of [['airElemental','stormElemental'],['waterElemental','iceElemental'],['fireElemental','energyElemental'],['earthElemental','magmaElemental']])assert.equal(after['core:'+upgrade],before['core:'+base],JSON.stringify({base,upgrade,before,after}));
  report.scenarios.push('conflux-upgrades-all-four-native-recruitment-stocks');await page.close();
 }
 if(!process.env.CASES||process.env.CASES==='preservation'){
  await boot({reroll:'shrine',preserveRewards:true});let gold=(await state()).resources[6];
  await walk(2);const first=(await state()).resources[6]-gold;assert(first>=1001&&first<=9999);
  const shrine=(await panel()).offers.find(row=>row.kind===4);assert(shrine);await buy(shrine);await page.locator('[data-mithril-close]').tap();
  await walk(-1);gold=(await state()).resources[6];await walk(1);const second=(await state()).resources[6]-gold;
  assert.equal(second,first,'Changing the offered spell must preserve the already rolled gold reward');
  report.scenarios.push('shrine-reroll-preserves-already-randomized-extra-rewards');await page.close();
 }
 for(const kind of ['shrine','hut','university']){
  if(process.env.CASES&&process.env.CASES!==kind&&process.env.CASES!=='rerolls')continue;
  for(let attempt=0;;++attempt){
   await boot({reroll:kind,universityTwo:!!process.env.UNIVERSITY_TWO,goldFunds:process.env.UNIVERSITY_POOR?2999:null});
   if(!process.env.UNIVERSITY_POOR||(await state()).resources[6]===2999)break;
   // Select a boundary fixture without the random starting gold gift.
   assert(attempt<10,'Unable to prepare the exact 2999-gold fixture');await page.close();
  }
  if(kind==='university'){
   const university=(await panel()).offers.find(row=>row.id===7&&row.kind===3);assert(university);await buy(university);
   await page.locator('[data-mithril-close]').tap();
  }
  await command(6);await page.waitForTimeout(150);
  const point=await page.evaluate(offset=>{const view=goonkMobileState.mapOverview.view;return{x:view.x+view.w/2+offset,y:view.y+view.h/2};},kind==='university'?32:64);
  await page.evaluate(point=>Module._vcmiMobilePointer(point.x,point.y,1),point);await wait(()=>goonkMobileState.hasPath);await command(2);
  if(kind==='university'){
   await wait(()=>goonkMobileState.mode==='dialog');const before=(await state()).resources[6];await command(1);
   const {verifyUniversityLesson}=await import('./wog-mithril-university-native-cases.mjs');
   await verifyUniversityLesson({state,command,wait,walk,page:()=>page,report,output,before});await page.close();continue;
  }
  for(let i=0;i<300;++i){const s=await state();if(s.mode==='dialog')await command(1);else if(s.mode==='map'&&!s.hasPath&&!s.heroMoving)break;await page.waitForTimeout(100);}
  const data=await panel();const offering=data.offers.find(row=>row.kind===(kind==='shrine'?4:5));assert(offering,JSON.stringify(data));
  assert(offering.current);await buy(offering);
  assert.notEqual((await state()).mithril.offers.find(row=>row.id===offering.id).current,offering.current);
  report.scenarios.push(kind+'-visited-object-rerolled-with-payment');await page.close();
 }
 assert.deepEqual(report.errors,[]);
 fs.writeFileSync(path.join(output,'result.json'),JSON.stringify({passed:true,...report},null,2));
}catch(error){
 if(page){await page.screenshot({path:path.join(output,'failure.png')}).catch(()=>{});fs.writeFileSync(path.join(output,'failure-state.json'),JSON.stringify(await state().catch(()=>null),null,2));const log=await page.evaluate(()=>{try{return Module.FS.readFile('/home/web_user/.cache/vcmi/VCMI_Client_log.txt',{encoding:'utf8'});}catch{return '';}}).catch(()=> '');fs.writeFileSync(path.join(output,'native-failure.log'),log);}
 console.error(error);process.exitCode=1;
}finally{await browser.close();}
