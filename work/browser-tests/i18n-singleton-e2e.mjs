import assert from 'node:assert/strict'
import {
  forEachBrowser,
  openEngineBridge,
  eventually,
} from './engine-bridge-fixture.mjs'

const markup = `<p>Settings</p><script type="module">
const first=await import("/web/i18n.mjs?first");
const session=window[Symbol.for("heroes-goonk.locale-session")];
const observer=session.observer;
const second=await import("/web/i18n.mjs?second");
reportEngineCall("observer",[observer===window[Symbol.for("heroes-goonk.locale-session")].observer]);
addEventListener("language",event=>{
 (event.detail==="fr"?first:second).setLanguage(event.detail);
 reportEngineCall("language",[first.getLanguage(),second.getLanguage()]);
 let count=0;
 const tick=()=>++count===8?reportEngineCall("frames",[count]):requestAnimationFrame(tick);
 requestAnimationFrame(tick);
});
addEventListener("append",event=>{const added=document.createElement("h1");added.textContent=event.detail;document.body.append(added);});
</script>`

await forEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage()
  const bridge = await openEngineBridge(page, {
    styles: [],
    modules: [],
    markup,
  })
  const label = page.getByRole('paragraph')
  await eventually(
    () => bridge.recorded('observer').flat(),
    ([shared]) => shared === true,
    'Duplicate module imports reuse the DOM observer',
  )
  const languages = [
    ['fr', 'Réglages'],
    ['en', 'Settings'],
    ['fr', 'Réglages'],
    ['en', 'Settings'],
  ]
  for (const [index, [language, text]] of languages.entries()) {
    await bridge.emit('language', language)
    await label.filter({ hasText: text }).waitFor()
    assert.equal(await label.innerText(), text)
    assert.deepEqual(bridge.recorded('language').at(-1), [language, language])
    await eventually(
      () => bridge.recorded('frames').length,
      (count) => count === index + 1,
      'Language changes cannot starve animation frames',
    )
  }
  await bridge.emit('append', 'Réglages')
  await page.getByRole('heading', { name: 'Settings', exact: true }).waitFor()
  assert.deepEqual(bridge.errors, [])
  console.log(
    'PASS',
    name,
    'duplicate locale imports, one observer, synchronized FR/EN and responsive animation',
  )
})
