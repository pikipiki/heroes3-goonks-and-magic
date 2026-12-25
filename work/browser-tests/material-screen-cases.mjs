import assert from 'node:assert/strict'
import { townServiceScreenCases } from './town-service-screen-cases.mjs'
import { assertScreenIdentity } from './screen-identity-cases.mjs'
import { assertTavernScreen, tavernScreenCases } from './tavern-screen-cases.mjs'
import { assertOnlineLobbyRemount, assertOnlineNotice, onlineNoticeScreenCases } from './online-notice-screen-cases.mjs'
import { constructionScreenCases, showTownConstructionScreen } from './town-construction-screen-cases.mjs'
import { assertCampaignClose, assertCampaignDialog, assertCampaignDialogReceipt, assertCampaignScreen, campaignDialogScreenCases, campaignScreenCases } from './campaign-screen-cases.mjs'
import {
  commanderLevelScreenCases,
  assertCommanderLevelScreen,
} from './commander-level-screen-cases.mjs'
import {
  campaignMediaScreenCases,
  assertCampaignMediaScreen,
  routeCampaignMedia,
} from './campaign-media-screen-cases.mjs'
import {
  troopManagementScreenCases,
  assertTroopManagementScreen,
} from './troop-management-screen-cases.mjs'
import {
  hostedFlowScreenCases,
  assertHostedFlowScreen,
  installHostedFlowFixture,
} from './hosted-flow-screen-cases.mjs'
import {
  hostedAlertsScreenCases,
  assertHostedAlertsScreen,
  hostedDeleteScreenCases,
  assertHostedDeleteScreen,
} from './hosted-saved-screen-cases.mjs'
import {
  troopEquipmentScreenCases,
  assertTroopEquipmentScreen,
} from './troop-equipment-screen-cases.mjs'
import {
  battleInspectionScreenCases,
  assertBattleInspectionScreen,
} from './battle-inspection-screen-cases.mjs'
import {
  battleCameraScreenCases,
  assertBattleCameraScreen,
} from './battle-camera-screen-cases.mjs'
import {
  henchmanScreenCases,
  assertHenchmanScreen,
} from './henchman-screen-cases.mjs'
import {
  adventureLoadingScreenCases,
  assertAdventureLoadingScreen,
} from './adventure-loading-screen-cases.mjs'
import {
  menuLaunchScreenCases,
  assertMenuLaunchScreen,
} from './menu-launch-screen-cases.mjs'
import {
  heroExchangeSplitScreenCases,
  assertHeroExchangeSplitScreen,
} from './hero-exchange-split-screen-cases.mjs'
import {
  onlineLoginScreenCases,
  assertOnlineLoginScreen,
} from './online-login-screen-cases.mjs'
import { marketScreenCases, assertMarketScreen } from './market-screen-cases.mjs'
import {
  mageGuildScreenCases,
  assertMageGuildScreen,
} from './mage-guild-screen-cases.mjs'
import {
  assertProgressionReceipt, assertProgressionScreen, progressionScreenCases,
} from './progression-screen-cases.mjs'
import {
  mithrilPriceScreenCases,
  assertMithrilPriceScreen,
} from './mithril-price-screen-cases.mjs'
import {
  assertSpellbookStateScreen,
  spellbookStateScreenCases,
} from './spellbook-state-screen-cases.mjs'
import {
  battleResultScreenCases,
  assertBattleResultScreen,
} from './battle-result-screen-cases.mjs'

export const supplementalScreenSuites = {
  construction: constructionScreenCases,
  tavern: tavernScreenCases,
  market: marketScreenCases,
  'mage-guild': mageGuildScreenCases,
  progression: progressionScreenCases,
  'mithril-prices': mithrilPriceScreenCases,
  'spellbook-states': spellbookStateScreenCases,
  campaigns: campaignScreenCases,
  'campaign-dialogs': campaignDialogScreenCases,
  'commander-level': commanderLevelScreenCases,
  'campaign-media': campaignMediaScreenCases,
  'troop-management': troopManagementScreenCases,
  'hosted-flow': hostedFlowScreenCases,
  'hosted-alerts': hostedAlertsScreenCases,
  'hosted-delete': hostedDeleteScreenCases,
  'troop-equipment': troopEquipmentScreenCases,
  'battle-inspection': battleInspectionScreenCases,
  'battle-camera': battleCameraScreenCases,
  'battle-results': battleResultScreenCases,
  henchman: henchmanScreenCases,
  'adventure-loading': adventureLoadingScreenCases,
  'menu-launch': menuLaunchScreenCases,
  'hero-exchange-split': heroExchangeSplitScreenCases,
  'online-login': onlineLoginScreenCases,
  'online-notices': onlineNoticeScreenCases,
}

const supplementalAssertions = new Map([
  ['hall-locked', assertHallAvailability],
  ['hall-adibou-sold-out', assertHallAvailability],
  ...onlineNoticeScreenCases.map(([screen]) => [screen, assertOnlineNotice]),
  ...tavernScreenCases.map(([screen]) => [screen, assertTavernScreen]),
  ...marketScreenCases.map(([screen]) => [screen, assertMarketScreen]),
  ...mageGuildScreenCases.map(([screen]) => [screen, assertMageGuildScreen]),
  ...progressionScreenCases.map(([screen]) => [screen, assertProgressionScreen]),
  ...mithrilPriceScreenCases.map(([screen]) => [screen, assertMithrilPriceScreen]),
  ...spellbookStateScreenCases.map(([screen]) => [screen, assertSpellbookStateScreen]),
  ...constructionScreenCases.map(([screen]) => [screen, showTownConstructionScreen]),
  ...campaignScreenCases.map(([screen]) => [screen, assertCampaignScreen]),
  ...campaignDialogScreenCases.map(([screen]) => [screen, assertCampaignDialog]),
  ...commanderLevelScreenCases.map(([screen]) => [screen, assertCommanderLevelScreen]),
  ...campaignMediaScreenCases.map(([screen]) => [screen, assertCampaignMediaScreen]),
  ...troopManagementScreenCases.map(([screen]) => [screen, assertTroopManagementScreen]),
  ...hostedFlowScreenCases.map(([screen]) => [screen, assertHostedFlowScreen]),
  ...hostedAlertsScreenCases.map(([screen]) => [screen, assertHostedAlertsScreen]),
  ...hostedDeleteScreenCases.map(([screen]) => [screen, assertHostedDeleteScreen]),
  ...troopEquipmentScreenCases.map(([screen]) => [screen, assertTroopEquipmentScreen]),
  ...battleInspectionScreenCases.map(([screen]) => [screen, assertBattleInspectionScreen]),
  ...battleCameraScreenCases.map(([screen]) => [screen, assertBattleCameraScreen]),
  ...battleResultScreenCases.map(([screen]) => [screen, assertBattleResultScreen]),
  ...henchmanScreenCases.map(([screen]) => [screen, assertHenchmanScreen]),
  ...adventureLoadingScreenCases.map(([screen]) => [
    screen,
    assertAdventureLoadingScreen,
  ]),
  ...menuLaunchScreenCases.map(([screen]) => [screen, assertMenuLaunchScreen]),
  ...heroExchangeSplitScreenCases.map(([screen]) => [
    screen,
    assertHeroExchangeSplitScreen,
  ]),
  ...onlineLoginScreenCases.map(([screen]) => [screen, assertOnlineLoginScreen]),
])

export function isSupplementalScreen(screen) {
  return supplementalAssertions.has(screen)
}

export async function assertSupplementalScreen(page, screen, language) {
  await supplementalAssertions.get(screen)?.(page, screen, language)
}

async function assertBackpackLabels(page) {
  const labels = page.locator('.hero-artifact-slot > strong:visible')
  assert.equal(await labels.count(), 3)
  const fits = await labels.evaluateAll((nodes) =>
    nodes.every((node) => {
      const card = node.parentElement.getBoundingClientRect()
      const text = document.createRange()
      text.selectNodeContents(node)
      return [...text.getClientRects()].every(
        (line) => line.left >= card.left - 1 && line.right <= card.right + 1 && line.bottom <= card.bottom + 1,
      )
    }),
  )
  assert(fits, 'Full artefact names fit inside their backpack cards')
}

export async function assertScreenReceipt(page, entry, language) {
  await assertScreenIdentity(page, entry[0], language)
  if (entry[0] === 'hero-backpack') await assertBackpackLabels(page)
  if (entry[0] === 'campaign-setup-scenario') await assertCampaignClose(page)
  if (entry[0].startsWith('campaign-dialog-')) await assertCampaignDialogReceipt(page, entry[0], stateFor(entry))
  if (entry[0] === 'online-create') await assertOnlineLobbyRemount(page, stateFor(entry))
  if (entry[0] === 'progression-family') await assertProgressionReceipt(page, stateFor(entry))
}

async function assertHallAvailability(page, screen, language) {
  const hall = page.locator('.hall-layout')
  const purchase = hall.locator('[data-hall-buy]')
  const help = hall.getByRole('button', { name: /^(How to unlock|Comment débloquer)/u })
  const locked = screen === 'hall-locked'
  const primary = locked ? help : purchase
  const unavailable = locked ? purchase : help
  const french = language === 'fr'
  await primary.waitFor({ state: 'visible' })
  assert.equal(await primary.isEnabled(), locked)
  assert.match(await primary.textContent(), locked
    ? (french ? /Comment débloquer/u : /How to unlock/u)
    : (french ? /Stock épuisé/u : /Sold out/u))
  assert.equal(await unavailable.isVisible(), false)
  if (process.env.UI_MATRIX_CAPTURE_SOURCE !== 'reference') assert.equal(await unavailable.count(), 0)
  if (!locked) assert.equal(await hall.locator('.hall-form canvas').count(), 2)
}

export async function routeSupplementalScreenAssets(page, cases) {
  if (cases.some(([screen]) => screen.startsWith('campaign-media-'))) {
    await routeCampaignMedia(page)
  }
  const hostedScreens = new Set(
    [...hostedFlowScreenCases, ...hostedAlertsScreenCases, ...hostedDeleteScreenCases].map(([screen]) => screen),
  )
  if (cases.some(([screen]) => hostedScreens.has(screen))) {
    const canCreate = cases.some(([screen]) => !screen.startsWith('hosted-recovery-'))
    await installHostedFlowFixture(page, canCreate)
  }
}

export const matrixViewports = {
  phone: [
    { width: 320, height: 568 },
    { width: 360, height: 640 },
    { width: 430, height: 932 },
    { width: 568, height: 280 },
    { width: 716, height: 279 },
    { width: 844, height: 390 },
  ],
  tablet: [
    { width: 820, height: 1180 },
    { width: 1180, height: 820 },
  ],
  desktop: [
    { width: 1024, height: 768 },
    { width: 1366, height: 768 },
  ],
}

// Public model shapes, no saves and no native engine mutations.
const unit={id:0,name:'Pikeman',count:15,attack:4,defense:5,damageMin:1,damageMax:3,health:10,speed:4,cost:[0,0,0,0,0,0,60,0],description:'A creature with a full description. '.repeat(12),abilities:['Immune to fear.','Protects nearby allies.']};
const resources=[9999,9999,9999,9999,9999,9999,9999999,9999],base={turn:true,day:8,resources,heroId:1,heroName:'Sylvia',heroMana:10,heroManaLimit:20,heroHasSpellbook:true,heroes:[{index:0,id:1,name:'Sylvia',movement:1500,mana:10,manaLimit:20}],towns:[{index:0,id:1,name:'Castle'}],armies:[{id:1,name:'Sylvia',needsLastStack:true,slots:[unit,...Array(6).fill(null)]}]};
const heroWindow={id:1,name:'Sylvia',owned:true,level:1,className:'Knight',mana:10,manaLimit:20,primarySkills:[2,2,1,1],commanderIcon:0,slots:Array.from({length:19},(_,slot)=>({slot}))};
const families=Array.from({length:7},(_,level)=>({level,count:20,variants:Array.from({length:3},(_,rank)=>({...unit,id:level*3+rank,level,rank,key:'',icon:'',built:rank<2,name:['Pikeman','Royal Pikeman','Ancestral Diamond Pikeman'][rank]}))}));
const lockedHallFamilies=[{...families[0],variants:families[0].variants.map(form=>({...form,requiredBuildingId:151}))},...families.slice(1)];
const adibouHallFamilies=[{level:7,count:0,variants:[
 {...unit,id:354,key:'goonk:adibou',icon:'',name:'Adibou',level:7,rank:0,count:0,built:true,cost:[0,0,0,0,0,1,3500,0]},
 {...unit,id:355,key:'goonk:adibouRoyal',icon:'',name:'Adibou royal',level:7,rank:1,count:0,built:true,cost:[0,0,0,0,0,2,4200,0]},
]}];
const spells=[{id:15,name:'Magic Arrow',cost:5,level:1,enabled:true,target:'enemy',description:unit.description},{id:16,name:'Fire Shield',cost:12,level:4,enabled:true,target:'ally',description:unit.description}];
const commanderState={mode:'dialog',dialogKind:'commander',dialogPresentation:{title:'Commander',unit:{...unit,name:'Hierophant'},choices:['Attack','Defense','Health','Damage','Speed','Magic'].map(label=>({label,inspectable:true,description:label+' — '+unit.description})),commanderTree:{masterRank:4,maxRank:5,skills:Array.from({length:6},(_,id)=>({id,rank:1})),abilities:[{id:6,requires:[0,1],name:'Flying',description:unit.description}]}}};
export const screenCases=[
 ['home',{mode:'menu'}],['connecting',{mode:'connecting',launchAction:20}],
 ['setup',{mode:'lobby',lobbyReady:true,lobbyHumanCount:1,selectedMap:'The King and Queen',difficulty:1,selectedFaction:0,factions:[{id:0,key:'core:castle',name:'Castle'}],maps:[{index:0,name:'The King and Queen',width:144,height:144,players:2,castleChoice:true}],players:[],wogOptionsEditable:true,wogOptions:Array(17).fill(-1)}],
 ['load',{mode:'load',lobbyReady:true,selectedMap:'Saved adventure',maps:[{index:0,name:'Saved adventure',width:144,height:144,players:2}]}],
 ['campaigns',{mode:'campaign',campaigns:Array.from({length:8},(_,index)=>({index,name:'A campaign with a complete title '+index}))}],
 ['campaign',{mode:'campaign-scenario',campaignScenario:{name:'Long Live the Queen',selected:0,bonus:0,difficulty:1,chooseDifficulty:true,canStart:true,scenarioName:'Homecoming',scenarioDescription:unit.description,scenarios:[{id:0,name:'Homecoming',available:true}],bonuses:[{id:0,description:'14 Pikemen'}]}}],
 ['login',{mode:'online-login',onlineHasAccount:false}],
 ['map',{mode:'map',hasPath:true,movement:1500}],
 ...['browser','create','preview','match','invite','scenario'].map(onlinePage=>['online-'+onlinePage,{mode:'online-lobby',onlinePage,onlineHost:true,onlineRoomLimit:8,onlinePlayerCount:8,onlinePlayers:['Sylvia','Orrin','Aislinn','Solmyr','Crag Hack','Kyrre','Tazar','Adela'],onlinePreview:{name:'A long room name',host:'Sylvia',size:7,limit:8},onlineAccount:'Sylvia',selectedMap:'The King and Queen',onlineScenarioFits:true,onlineScenarios:[],onlineCheatsAllowed:false}]),
 ['mithril',{mode:'map',mithrilEnabled:true,mithril:{amount:999,revision:1,offers:Array.from({length:9},(_,kind)=>({kind,id:kind,name:'Site '+kind,cost:100,available:true,active:false,choice:0,protection:false,days:0,x:12,y:34}))}},'button[data-mithril-open]'],
 ['builder',{mode:'town',caveBuilder:{available:true,hero:1,town:2,remaining:10,canAct:true,buildings:Array.from({length:24},(_,i)=>({building:i,name:'Bâtiment '+i,gold:500,enabled:true,salvage:[1,0,2,0,0,0]}))}},'[data-builder-open]'],

 ...['army','worn','skills'].map(tab=>['hero-'+tab,{mode:'hero',heroWindow},`[data-hero-tab=${tab}]`]),
 ['hero-backpack',{mode:'hero',heroWindow:{...heroWindow,backpack:[
  {slot:19,name:'Globe de Vulnérabilité',icon:0},
  {slot:20,name:'Rondache du Roi Gnoll',icon:1},
  {slot:21,name:'Pendentif de la Couronne impériale de cristal',icon:2},
 ]}},'[data-hero-tab=backpack]'],
 ['hero-worn-filled',{mode:'hero',heroWindow:{...heroWindow,slots:heroWindow.slots.map(slot=>[16,17].includes(slot.slot)?{...slot,name:slot.slot===16?'Catapult':'Spellbook',icon:0,movable:false,description:unit.description}:slot)}},'[data-hero-tab=worn]'],
 ['hero-catapult',{mode:'hero',heroWindow:{...heroWindow,slots:heroWindow.slots.map(slot=>slot.slot===16?{...slot,name:'Catapult',icon:0,movable:false,description:'Catapult effects. '+unit.description.repeat(5)}:slot)}},'[data-hero-tab=worn]','[data-hero-slot="16"]'],
 ['hero-army-selected',{mode:'hero',troopEquipment:true,heroWindow},'[data-hero-tab=army]','[data-army-slot="0"]'],
 ['hero-army-split',{mode:'hero',troopEquipment:true,heroWindow},'[data-hero-tab=army]','[data-army-slot="0"]','#hero-army-split'],
 ['creature',{mode:'creature',creatureUnit:unit}],
 ['creature-upgrades',{mode:'creature',creatureUnit:unit,creatureUpgrades:[{...unit,id:1,name:'Halberdier',affordable:true}]}],
 ['hall',{mode:'fort',fortRows:[],fortFamilies:families,previewUnits:[],buildings:[]}],
 ['hall-locked',{mode:'fort',fortRows:[],fortFamilies:lockedHallFamilies,previewUnits:[],buildings:[{id:151,name:'Ancestral dwelling',built:false}]},'[data-family-select="2"]'],
 ['hall-adibou-sold-out',{mode:'fort',fortRows:[],fortFamilies:adibouHallFamilies,previewUnits:[],buildings:[]}],
 ['recruit',{mode:'recruit',recruitUnit:unit,previewUnits:[{...unit,upgradeRank:1},{...unit,id:1,name:'Royal Pikeman',upgradeRank:2},{...unit,id:2,name:'Ancestral Diamond Pikeman',upgradeRank:3}],recruitAmount:1,recruitMaximum:15}],
 ['recruit-single',{mode:'recruit',recruitUnit:unit,previewUnits:[unit],recruitAmount:1,recruitMaximum:15}],
 ['spellbook-combat',{mode:'spellbook',spellbook:{readOnly:false,scrollable:true,combatSpells:true,mana:30,manaLimit:40,page:0,pages:1,school:-1,inCombat:true,spells}}],
 ['spellbook-adventure',{mode:'spellbook',spellbook:{readOnly:false,scrollable:false,combatSpells:false,mana:30,manaLimit:40,page:0,pages:2,school:-1,inCombat:false,spells}}],
 ['spellbook-readonly',{mode:'spellbook',spellbook:{readOnly:true,scrollable:false,combatSpells:false,mana:30,manaLimit:40,page:0,pages:2,school:-1,inCombat:false,spells}}],
 ['mage-guild',{mode:'mage-guild',mageGuild:{town:1,levels:5,built:3,spells:spells.map(spell=>({...spell,x:0,y:0}))}}],
 ['tavern',{mode:'dialog',dialogKind:'tavern',tavern:{cost:2500,canRecruit:true,thievesGuild:{x:300,y:400,w:32,h:32},invite:{x:340,y:400,w:32,h:32},rumor:'A rumor from the barkeep.'},tavernHeroes:{0:{id:31,name:'Melodia',className:'Druid',level:1},1:{id:32,name:'Ryland',className:'Ranger',level:1}}}],
 ['blacksmith',{mode:'dialog',dialogKind:'blacksmith',blacksmith:{unit:{name:'Ammo Cart'},cost:1000,canBuy:true}}],
 ['market',{mode:'market',resourceTypes:[],marketQuotes:[[0,6,2,25]]},'[data-side=give] [data-resource-id="0"]','[data-side=receive] [data-resource-id="6"]'],
 ['commander',commanderState],
 ['commander-tree',commanderState,'[data-commander-tree]'],
 ['message',{mode:'dialog',dialogKind:'message',dialogPresentation:{title:'Game message',lines:[unit.description],choices:[],cancel:true}}],
 ['reward',{mode:'dialog',dialogKind:'source-campaign',campaignPending:true,dialogPresentation:{queryId:70,title:'Choose your reward',lines:[unit.description],choices:[],cancel:true}}],
 ['battle-result',{mode:'dialog',dialogKind:'battle-result',battleResult:{won:true,description:'A glorious victory!',sides:[{name:'Sylvia',winner:true,losses:[{...unit,count:1}]},{name:'Enemy',winner:false,losses:[]}]}}],
 ['exchange',{mode:'hero-exchange',heroExchange:{troopsOnly:true,garrison:false,heroes:[{id:1,name:'Sylvia',owned:true,slots:[],army:{needsLastStack:true,slots:[unit]}},{id:2,name:'Orrin',owned:true,slots:[],army:{needsLastStack:true,slots:[{...unit,count:10}]}}]}}],
 ['battle',{mode:'battle',activeStack:1,heroCanCast:true,canWait:true,canRetreat:true,battleUnits:[{...unit,stackId:1,id:1,x:100,y:200,enemy:false},{...unit,stackId:2,id:2,x:500,y:200,enemy:true}],activeUnit:{...unit,stackId:1,id:1,x:100,y:200},battleCells:[],battleReady:true}],
 ['settings',{mode:'map',mapSettings:{moveTime:150,enemyMoveTime:150}},'#game-menu-toggle','[data-menu=settings]'],
 ['cheats',{mode:'map',cheatsAllowed:true},'#game-menu-toggle','[data-menu=cheats]'],
 ['storage',{mode:'map'},'#game-menu-toggle','[data-menu=storage]'],
 ['storage-blocked',{mode:'battle'},'#game-menu-toggle','[data-menu=storage]'],
 ...townServiceScreenCases,
];
export const stateFor=entry=>({...base,...entry[1]});

export function matrixCasesFor(format, selection) {
  const requested = selection?.split(',')
  const cases = format === 'desktop'
    ? [['hosted-home', { mode: 'menu', day: 0 }, '#game-menu-toggle']]
    : requested
      ? [...screenCases, ...Object.values(supplementalScreenSuites).flat()]
      : screenCases
  return selection ? cases.filter(([screen]) => requested.includes(screen)) : cases
}
