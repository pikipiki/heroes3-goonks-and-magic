import { constructionCatalogue } from './construction-catalogue.mjs'
import { openEngineBridge, savedLanguage } from './engine-bridge-fixture.mjs'

import type { Browser } from 'playwright-core'
import type {
  ConstructionProject,
  ConstructionScene,
} from './construction-menu-fixture.types.mts'

const markup = `<style>canvas#canvas{display:none}html,body{margin:0;width:100%;height:100%;overflow:hidden}#mobile-app{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;container:goonk-viewport / size!important;display:block!important}#mobile-app .mobile-sheet{position:absolute!important}</style><div id="mobile-app" data-active="true" data-sheet="build"><section class="mobile-sheet" role="dialog" aria-label="Construction"><header class="sheet-head"><h2>Bâtiments</h2><button data-ui="close-sheet">×</button></header><div class="sheet-body"></div></section></div><script type="module">
import"/web/i18n.mjs";import{createTownBuildingMenu}from"/web/town-building-menu.mjs";
let model={mode:"town",buildings:[]};
const sheet=document.querySelector(".mobile-sheet"),body=sheet.querySelector(".sheet-body");
const controller=createTownBuildingMenu({body,getState:()=>model,asset:()=>"",canOpen:()=>true,openSheet:()=>{},closeSheet:()=>reportEngineCall("command",["close"]),command:(...args)=>reportEngineCall("command",args),notify:()=>{}});
addEventListener("open",({detail:{state,target}})=>{controller.cancel(true);model=state;controller.open(target);});
addEventListener("model",event=>{model=event.detail;controller.update(model);});
const metrics=node=>({top:node.scrollTop,client:node.clientHeight,scroll:node.scrollHeight,box:boxOf(node),overflow:getComputedStyle(node).overflowY});
addEventListener("route",()=>{const stepper=sheet.querySelector(".building-project [data-ui-stepper]"),collapse=getComputedStyle(sheet.querySelector(".building-project .MuiCollapse-root")),touch=[];
 for(let node=stepper;node;node=node.parentElement)touch.push(getComputedStyle(node).touchAction);
 reportEngineCall("route",[{body:metrics(body),stepper:metrics(stepper),touch,transition:collapse.transitionProperty,duration:collapse.transitionDuration}]);});
const boxOf=node=>{const {x,y,right,bottom}=node.getBoundingClientRect();return{x,y,right,bottom};};
addEventListener("inspect",()=>{const dock=sheet.querySelector(":scope>.building-actions"),controls=sheet.querySelector(".building-controls"),cards=sheet.querySelector(".building-cards");reportEngineCall("layout",[{
 scrollers:[...sheet.querySelectorAll("*")].filter(node=>node.clientHeight>0&&node.scrollHeight>node.clientHeight+2&&/auto|scroll/.test(getComputedStyle(node).overflowY)).map(node=>node.className),
 surface:dock?.dataset.uiSurface,background:dock&&getComputedStyle(dock).backgroundImage,sheet:boxOf(sheet),
 parts:[...sheet.querySelectorAll(".sheet-head,.building-detail,.building-project,.building-side-info,.building-actions")].filter(node=>node.offsetWidth).map(boxOf),
 outer:document.documentElement.scrollHeight>innerHeight+2,
 columns:cards&&getComputedStyle(cards).gridTemplateColumns.split(" ").length,
 spare:controls&&controls.scrollWidth-controls.clientWidth,controls:controls&&boxOf(controls),
 summaries:[...sheet.querySelectorAll(".building-summary")].map(node=>node.textContent.trim().split(/\\s+/).length),
}]);});
</script>`

export function projectOf(
  faction: string,
  language: string,
): ConstructionProject {
  const catalogue = constructionCatalogue(faction, language)
  const [target] = catalogue.routes.sort(
    (first, second) => second.steps.length - first.steps.length,
  )

  if (target === undefined) {
    throw new Error('Missing construction route')
  }

  const goal = catalogue.buildings.find(({ key }) =>
    key.endsWith(`:${target.key}`),
  )

  if (goal === undefined) {
    throw new Error('Missing target building')
  }

  const state = {
    mode: 'fort',
    turn: true,
    townFaction: catalogue.faction,
    townName: 'Test',
    armyTownId: 1,
    resources: [999, 999, 999, 999, 999, 999, 999999],
    buildings: catalogue.buildings,
  }
  return { state, target: { id: goal.id, name: target.name }, target26: target }
}

export async function openConstruction(
  browser: Browser,
  language: string,
): Promise<ConstructionScene> {
  const page = await browser.newPage({
    hasTouch: true,
    storageState: savedLanguage(language),
  })
  const bridge = await openEngineBridge(page, {
    styles: ['mobile.css', 'h3-theme.css', 'mobile-upgrade.css'],
    modules: [],
    markup,
  })
  const sheet = page.getByRole('dialog', { name: 'Construction' })
  const goal = sheet.getByRole('button', { name: /^(Objectif|Goal)/ })
  return {
    page,
    bridge,
    sheet,
    goal,
    back: sheet.getByRole('button', { name: /^(Retour|Back)$/ }),
    steps: sheet
      .getByRole('tablist', {
        name: /^(Étapes de construction|Construction steps)$/,
      })
      .getByRole('tab'),
    layout: async () => {
      await bridge.emit('inspect')
      const inspectedLayout = bridge.recorded('layout').at(-1)

      if (inspectedLayout === undefined) {
        throw new Error('Missing construction layout')
      }

      return inspectedLayout[0]
    },
    openProject: async ({ state, target }) => {
      await bridge.emit('open', { state, target })
      await goal.waitFor()
      if ((await goal.getAttribute('aria-expanded')) !== 'true')
        await goal.click()
    },
  }
}
