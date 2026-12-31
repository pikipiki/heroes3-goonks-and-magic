import { MATERIAL_FIXTURE_NODES } from './material-fixture-source.mts'
import assert from 'node:assert/strict'
import {
  focusedElement,
  forEachBrowser,
  openEngineBridge,
  eventually,
} from './engine-bridge-fixture.mjs'
import type { Locator, Page } from 'playwright'
import type { EngineBridge } from './engine-bridge-fixture.mjs'
interface StructureRecord {
  readonly [key: string]: unknown
}
type StructureExpected = Readonly<Record<string, unknown>>
interface Viewport {
  readonly width: number
  readonly height: number
}
interface QuestionOptions {
  readonly title: string
  readonly message: string
  readonly confirmLabel?: string
  readonly cancelLabel?: string
  readonly closeLabel?: string
}
interface Controls {
  readonly page: Page
  readonly bridge: EngineBridge
  readonly button: (name: string) => Locator
  readonly first: Locator
  readonly second: Locator
  readonly opener: Locator
  readonly input: Locator
  readonly closes: () => string[]
  readonly expectStructure: (
    expected: StructureExpected,
    message: string,
  ) => Promise<StructureRecord>
}

const markup = `<style>html,body{margin:0}canvas#canvas{position:absolute;top:0;visibility:hidden}#mobile-app{position:relative;width:100vw;height:100vh;container:goonk-viewport/size}.mobile-play{position:absolute;top:56px;left:0;right:0;bottom:0}.native-window{position:absolute;inset:16px;background:#291c13;color:white;padding:16px}.native-window[hidden]{display:none}</style><section id="mobile-app"></section><script type="module">
import{renderMaterialNodes,createMaterialDialogBoundary,requestMaterialConfirmation,requestMaterialNotice}from"/web/ui/mui-runtime.mjs";${MATERIAL_FIXTURE_NODES};const mountFixture=(host,fixture,options)=>renderMaterialNodes(host,materialFixtureNodes(host,fixture),options);
const app=document.querySelector("#mobile-app");
mountFixture(app,\`<button id="opener">Open dialog</button><main class="mobile-play"><section id="first" class="native-window" aria-labelledby="first-title" hidden><h2 id="first-title">Native first</h2><button id="native-action">Native command</button><button id="nested-open">Nested dialog</button><input id="native-input" aria-label="Native value" value="kept"><canvas id="native-canvas" role="img" aria-label="Native scene" width="120" height="40"></canvas></section><section id="second" class="native-window" aria-label="Native second" hidden><button id="second-action">Second command</button></section></main>\`);
const find=id=>document.querySelector(id);
const nodes={first:find("#first"),second:find("#second"),action:find("#native-action"),input:find("#native-input"),canvas:find("#native-canvas")};
const originals={...nodes};
const boundaries={};
const show=key=>{nodes[key].hidden=false;boundaries[key].setOpen(true);};
const hide=key=>{nodes[key].hidden=true;boundaries[key].setOpen(false);};
nodes.action.addEventListener("click",()=>reportEngineCall("native",["command"]));
nodes.first.addEventListener("keydown",event=>event.stopPropagation());
for(const key of["first","second"])boundaries[key]=createMaterialDialogBoundary(nodes[key],{onClose:(event,reason)=>{reportEngineCall("close",[key,reason]);hide(key);}});
find("#opener").addEventListener("click",()=>show("first"));
find("#nested-open").addEventListener("click",()=>show("second"));
addEventListener("show",()=>show("first"));
addEventListener("reopen",()=>{show("first");hide("first");show("first");});
addEventListener("dispose",event=>event.detail.forEach(key=>boundaries[key].dispose()));
addEventListener("ask",event=>{const {kind,options}=event.detail;const request=kind==="notice"?requestMaterialNotice:requestMaterialConfirmation;request(options).then(value=>reportEngineCall("answer",[kind,value??null]));});
addEventListener("inspect",()=>reportEngineCall("structure",[{
 sameNodes:originals.first===find("#first")&&originals.action===find("#native-action")&&originals.input===find("#native-input")&&originals.canvas===find("#native-canvas"),
 parents:["first","second"].map(key=>nodes[key].parentElement.classList.contains("mobile-play")),
 papers:["first","second"].map(key=>nodes[key].classList.contains("MuiDialog-paper")&&!!nodes[key].closest(".MuiDialog-container")),
 roots:document.querySelectorAll(".MuiDialog-root").length,
 backdrops:document.querySelectorAll(".MuiBackdrop-root").length,
 boundaries:document.querySelectorAll("[data-ui-dialog-boundary]").length,
}]));
</script>`

const restored = { parents: [true, true], papers: [false, false], roots: 0 }

function controlsFor(page: Page, bridge: EngineBridge): Controls {
  const dialog: (name: string) => Locator = (name) =>
    page.getByRole('dialog', { name, exact: true })

  const button: (name: string) => Locator = (name) =>
    page.getByRole('button', { name, exact: true })

  const structure: () => Promise<StructureRecord> = async () => {
    await bridge.emit('inspect')

    const latest = bridge.recorded('structure').at(-1)
    if (latest === undefined) {
      throw new Error('Missing dialog report')
    }

    return latest[0]
  }

  return {
    page,
    bridge,
    button,
    first: dialog('Native first'),
    second: dialog('Native second'),
    opener: button('Open dialog'),
    input: page.getByRole('textbox', { name: 'Native value' }),
    closes: () => bridge.recorded('close').map((entry) => entry.join(':')),
    expectStructure: (expected, message) =>
      eventually(
        structure,
        (actual) =>
          Object.entries(expected).every(
            ([key, value]) =>
              JSON.stringify(actual[key]) === JSON.stringify(value),
          ),
        message,
      ),
  }
}

async function checkAdoption({
  controls,
  viewport,
}: {
  controls: Controls
  viewport: Viewport
}): Promise<void> {
  const { first, opener, button, bridge, page } = controls
  await opener.click()
  await first.waitFor()
  assert.equal(await first.getAttribute('aria-modal'), 'true')
  await controls.expectStructure(
    { sameNodes: true, papers: [true, false], roots: 1, backdrops: 1 },
    'The native window becomes the paper of one real dialog',
  )
  await eventually(
    () => first.boundingBox(),
    (box) => {
      if (box === null) {
        throw new Error('Missing dialog bounds')
      }

      return (
        Math.abs(box.x - 16) < 1 &&
        Math.abs(box.y - 72) < 1 &&
        Math.abs(box.height - viewport.height + 88) < 1 &&
        Math.abs(box.width - viewport.width + 32) < 1
      )
    },
    'Original viewport geometry preserved',
  )
  await page.getByText('Open dialog', { exact: true }).focus()
  await eventually(
    () => focusedElement(first),
    Boolean,
    'Focus stays inside the active native paper',
  )
  const before = bridge.recorded('native').length
  await button('Native command').click()
  await bridge.settle()
  assert.equal(bridge.recorded('native').length, before + 1)
  await controls.input.fill('changed')
}

async function checkNestedDialog(controls: Controls): Promise<void> {
  const { first, second, button, page, bridge } = controls
  await button('Nested dialog').click()
  await second.waitFor()
  await controls.expectStructure({ roots: 2 }, 'A second real dialog opens')
  assert.equal(await page.getByRole('dialog').count(), 1)
  const before = controls.closes().length
  await button('Second command').focus()
  await page.keyboard.press('Escape')
  await controls.expectStructure(
    { roots: 1, parents: [false, true], papers: [true, false] },
    'The closed child returns to its original parent',
  )
  assert.deepEqual(controls.closes().slice(before), ['second:escapeKeyDown'])
  await first.waitFor()
  assert.equal(await controls.input.inputValue(), 'changed')
  await button('Native command').focus()
  await page.keyboard.press('Escape')
  await controls.expectStructure(restored, 'The closed parent is restored')
  assert.deepEqual(controls.closes().slice(before + 1), ['first:escapeKeyDown'])
  await eventually(
    () => focusedElement(page.getByRole('button', { name: 'Open dialog' })),
    Boolean,
    'Closing restores the initial focus',
  )
  await bridge.emit('show')
  await first.waitFor()
  const beforeBackdrop = controls.closes().length
  await page.mouse.click(4, 60)
  await controls.expectStructure(restored, 'The backdrop closes the dialog')
  assert.deepEqual(controls.closes().slice(beforeBackdrop), [
    'first:backdropClick',
  ])
}

async function checkRestoration(controls: Controls): Promise<void> {
  const { bridge, first } = controls
  await bridge.emit('reopen')
  await first.waitFor()
  await controls.expectStructure(
    { papers: [true, false], roots: 1 },
    'Rapid close and reopen keeps the original paper adopted',
  )
  await bridge.emit('dispose', ['first'])
  await controls.expectStructure(
    { parents: [true, true] },
    'Disposal restores the native window',
  )
}

async function checkQuestion(
  controls: Controls,
  kind: 'confirm' | 'notice',
  options: QuestionOptions,
  choice: string,
  expected: boolean | null,
): Promise<void> {
  const { page, bridge, button } = controls
  const question = page.getByRole('dialog', { name: options.title })

  const answers: () => unknown[][] = () => bridge.recorded('answer')

  const before = answers().length
  await bridge.emit('ask', { kind, options })
  await question.waitFor()
  assert(await question.getByText(options.message).isVisible())
  await button(choice).click({ trial: true })
  await page.mouse.click(4, 4)
  await page.mouse.click(4, 60)
  await bridge.settle()
  assert.equal(answers().length, before, 'An outside press gives no answer')
  assert(await question.isVisible())
  await button(choice).click()
  await question.waitFor({ state: 'detached' })
  await eventually(answers, ({ length }) => length > before, 'One answer')
  assert.deepEqual(answers().slice(before), [[kind, expected]])
}

async function checkQuestions(controls: Controls): Promise<void> {
  const confirmation = {
    title: 'Confirm action',
    message: 'Existing native wording',
    confirmLabel: 'Confirm',
    cancelLabel: 'Cancel',
  }
  const notice = {
    title: 'Information',
    message: 'Existing notice wording',
    closeLabel: 'Close',
  }
  await checkQuestion(controls, 'confirm', confirmation, 'Cancel', false)
  await checkQuestion(controls, 'confirm', confirmation, 'Confirm', true)
  await checkQuestion(controls, 'notice', notice, 'Close', null)
}

await forEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage({ hasTouch: true })
  const bridge = await openEngineBridge(page, {
    styles: [],
    modules: [],
    markup,
  })
  const controls = controlsFor(page, bridge)
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 716, height: 279 },
  ]) {
    await page.setViewportSize(viewport)
    await checkAdoption({ controls, viewport })
    await checkNestedDialog(controls)
  }

  await checkRestoration(controls)
  await checkQuestions(controls)
  await bridge.emit('dispose', ['first', 'second'])
  await controls.expectStructure({ boundaries: 0 }, 'No boundary remains')
  assert.deepEqual(bridge.errors, [])
  console.log(
    'PASS',
    name,
    'real Dialog adoption, native identities, commands, geometry, stack, Escape/backdrop, restoration',
  )
})
