import { openEngineBridge } from './engine-bridge-fixture.mjs'

import type { Page } from 'playwright'

const styles = [
  'mobile',
  'h3-theme',
  'mobile-review',
  'mobile-refinement',
  'mobile-followup',
  'mobile-compact',
]
const markup = `<style>#mobile-viewport{position:fixed;inset:0;container:goonk-viewport / size}#mobile-app{position:absolute;inset:0;--control-rail:180px}</style><div id="mobile-viewport"><div id="mobile-app"></div></div><script type="module">
import{createDialogPresentation}from"/web/dialog-presentation.mjs";
import{guardOnlineNameKeyboard}from"/web/online-login.mjs";
document.documentElement.classList.add("goonk-mobile");
guardOnlineNameKeyboard(window);
window.addEventListener("keydown",event=>reportEngineCall("native-key",[event.key]),{capture:true});
const accept=kind=>answer=>{reportEngineCall(kind,[answer]);return true;};
const dialog=createDialogPresentation({root:document.querySelector("#mobile-app"),command:(...args)=>reportEngineCall("command",args),pointer(){},scriptReply:accept("reply"),scriptDraft:accept("draft")});
addEventListener("goonk-state",event=>{for(const state of event.detail.updates)dialog.update(state);});
</script>`

export const sizes = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 568, height: 320 },
  { width: 844, height: 390 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1180, height: 820 },
]
export const mapState = (campaignPending: boolean) => ({
  mode: 'map',
  campaignPending,
})
export const questState = (dialogPresentation: unknown) => ({
  mode: 'dialog',
  dialogKind: 'source-campaign',
  campaignPending: true,
  dialogPresentation,
})

export async function openCampaignDialog(page: Page) {
  const bridge = await openEngineBridge(page, {
    styles: styles.map((name) => name + '.css'),
    modules: [],
    markup,
  })
  return {
    ...bridge,
    update: (...updates: unknown[]) => bridge.replace({ updates }),
  }
}
