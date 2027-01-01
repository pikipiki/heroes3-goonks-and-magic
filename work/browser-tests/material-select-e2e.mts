import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import { chromium, webkit } from 'playwright-core'
import assert from 'node:assert/strict'
declare const window: Window & typeof globalThis & { readonly ready?: boolean }
for (const [kind, engine] of Object.entries({ chromium, webkit })) {
  const browser = await engine.launch({ headless: true })
  try {
    const p = await browser.newPage({
        viewport: { width: 390, height: 740 },
        hasTouch: true,
      }),
      errors: string[] = []
    p.on('pageerror', (error) => errors.push(error.message))
    await p.route('**/web/**', (route) =>
      route.fulfill({
        path: findBrowserModuleFile(
          process.cwd(),
          'web/' + new URL(route.request().url()).pathname.split('/web/')[1],
        ),
      }),
    )
    await p.route('**/select-test*', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><link rel=stylesheet href=/web/mobile.css><link rel=stylesheet href=/web/h3-theme.css><link rel=stylesheet href=/web/lobby-choices.css><link rel=stylesheet href=/web/material-select.css><div id=mobile-app><dialog class=lobby-picker><header><h2>Carte d’aventure</h2></header><div class=lobby-picker-content><label>Rechercher<input type=search></label><div class=lobby-picker-grid><article><span class=lobby-choice-name>Petite carte</span></article><article><span class=lobby-choice-name>Grande carte</span></article></div><p class=lobby-picker-empty hidden></p></div><footer><output aria-label=Changes>0</output><output aria-label=Backs>0</output><button id=back>Retour</button></footer></dialog></div><script type=module>
  import {setLanguage}from'/web/i18n.mjs';setLanguage('fr');import {useScreenComponents}from'/web/ui/screen.mjs';import {mountScenarioFilters}from'/web/scenario-filters.mjs';import {protectTouchClicks}from'/web/mobile-press.mjs';
 const root=document.querySelector('#mobile-app'),dialog=root.querySelector('dialog');root.style.display='block';protectTouchClicks(root);useScreenComponents(dialog);window.filters=mountScenarioFilters(dialog);window.entries=[...document.querySelectorAll('article')].map((row,i)=>({row,name:row.textContent,map:{width:i?144:36,height:i?144:36,players:i?4:2,humanCounts:[1],castleChoices:i?0:1}}));const changes=document.querySelector('[aria-label=Changes]'),backs=document.querySelector('[aria-label=Backs]');dialog.addEventListener('change',()=>{changes.textContent=String(Number(changes.textContent)+1);});document.querySelector('#back').onclick=()=>{backs.textContent=String(Number(backs.textContent)+1);};const query=new URLSearchParams(location.search);const french=query.get('language')!=='en';if(!french)setLanguage('en');filters.update(entries,{french});if(query.get('locked')){document.querySelector('[data-filter=computers]').disabled=true;document.querySelector('[data-filter=size]').value='S';filters.update(entries,{french:false});}dialog.showModal();window.ready=true;
 </script>`,
      }),
    )
    await p.goto('http://localhost/select-test')
    await p.waitForFunction(() => window.ready)
    const changes = p.getByRole('status', { name: 'Changes' }),
      backs = p.getByRole('status', { name: 'Backs' })
    await p.getByRole('button', { name: /^Filtres/ }).tap()
    await p.getByRole('combobox', { name: 'Taille' }).tap()
    await p.getByRole('listbox').waitFor({ state: 'visible' })
    await p.getByRole('option', { name: 'XL', exact: true }).tap()
    await p.getByRole('listbox').waitFor({ state: 'hidden' })
    const selectedSize = await p
      .getByRole('combobox', { name: 'Taille' })
      .textContent()
    if (selectedSize === null) {
      throw new Error('Missing size text')
    }

    assert.match(selectedSize, /XL/)
    assert.equal(await p.getByRole('article').count(), 1)
    assert.equal(await changes.textContent(), '1')
    await p.getByRole('combobox', { name: 'Taille' }).tap()
    await p.getByRole('listbox').waitFor({ state: 'visible' })
    await p.keyboard.press('Escape')
    await p.getByRole('listbox').waitFor({ state: 'hidden' })
    assert(
      await p.getByRole('dialog', { name: 'Carte d’aventure' }).isVisible(),
    )
    await p.getByRole('combobox', { name: 'Taille' }).tap()
    await p.getByRole('listbox').waitFor({ state: 'visible' })
    await p.touchscreen.tap(2, 2)
    await p.getByRole('listbox').waitFor({ state: 'hidden' })
    assert.equal(
      await backs.textContent(),
      '0',
      'Outside dismissal never presses a button underneath',
    )
    assert.equal(await changes.textContent(), '1')
    await p.getByRole('button', { name: 'Réinitialiser' }).tap()
    const clearedSize = await p
      .getByRole('combobox', { name: 'Taille' })
      .textContent()
    if (clearedSize === null) {
      throw new Error('Missing size text')
    }

    assert.match(clearedSize, /Indifférent/)
    assert.equal(await p.getByRole('article').count(), 2)
    await p.getByRole('combobox', { name: 'Taille' }).focus()
    await p.keyboard.press('ArrowDown')
    await p.keyboard.press('End')
    await p.keyboard.press('Enter')
    const keyboardSize = await p
      .getByRole('combobox', { name: 'Taille' })
      .textContent()
    if (keyboardSize === null) {
      throw new Error('Missing size text')
    }

    assert.match(keyboardSize, /XL/)
    assert.equal(await changes.textContent(), '2')
    for (const size of [
      { width: 390, height: 740 },
      { width: 740, height: 390 },
    ]) {
      await p.setViewportSize(size)
      await p.waitForFunction((width) => innerWidth === width, size.width)
      await p.getByRole('combobox', { name: 'Taille' }).tap()
      await p.getByRole('listbox').waitFor({ state: 'visible' })
      const box = await p.getByRole('listbox').boundingBox()
      if (box === null) {
        throw new Error('Missing listbox bounds')
      }

      assert(
        box.x >= 0 &&
          box.y >= 0 &&
          box.x + box.width <= size.width + 1 &&
          box.y + box.height <= size.height + 1,
        JSON.stringify(box),
      )
      await p.screenshot({
        path: '/tmp/material-select-' + kind + '-' + size.width + '.png',
      })
      await p.keyboard.press('Escape')
      await p.getByRole('listbox').waitFor({ state: 'hidden' })
    }

    await p.getByRole('combobox', { name: 'Taille' }).tap()
    await p.getByRole('listbox').waitFor({ state: 'visible' })
    await p.setViewportSize({ width: 390, height: 740 })
    await p.waitForFunction(() => {
      const listbox = document.querySelector('[role=listbox]')
      if (listbox === null) {
        throw new Error('Missing listbox')
      }

      const box = listbox.getBoundingClientRect()

      return (
        innerWidth === 390 &&
        box.left >= 0 &&
        box.top >= 0 &&
        box.right <= 391 &&
        box.bottom <= 741
      )
    })
    assert(
      await p.getByRole('listbox').isVisible(),
      'Rotation keeps the open listbox',
    )
    const rotatedBox = await p.getByRole('listbox').boundingBox()
    if (rotatedBox === null) {
      throw new Error('Missing listbox bounds')
    }

    assert(
      rotatedBox.x >= 0 &&
        rotatedBox.y >= 0 &&
        rotatedBox.x + rotatedBox.width <= 391 &&
        rotatedBox.y + rotatedBox.height <= 741,
      JSON.stringify(rotatedBox),
    )
    await p.keyboard.press('Escape')
    await p.getByRole('listbox').waitFor({ state: 'hidden' })
    await p.goto(new URL('?language=en', p.url()).href)
    await p.waitForFunction(() => window.ready)
    await p.getByRole('button', { name: /^Filters/ }).tap()
    await p.getByRole('combobox', { name: 'Size' }).tap()
    await p.getByRole('listbox').waitFor({ state: 'visible' })
    assert(
      await p.getByRole('option', { name: 'Any', exact: true }).isVisible(),
    )
    await p.keyboard.press('Escape')
    await p.getByRole('listbox').waitFor({ state: 'hidden' })
    await p.goto(new URL('?language=en&locked=1', p.url()).href)
    await p.waitForFunction(() => window.ready)
    await p.getByRole('button', { name: /^Filters/ }).tap()
    assert(await p.getByRole('combobox', { name: 'Computers' }).isDisabled())
    const lockedSize = await p
      .getByRole('combobox', { name: 'Size' })
      .textContent()
    if (lockedSize === null) {
      throw new Error('Missing locked size')
    }

    assert.equal(
      lockedSize.trim(),
      'S',
      'Native value updates refresh the visible field',
    )
    assert.deepEqual(errors, [])
    console.log(
      'PASS',
      kind,
      'touch guard, real filters, keyboard, dismissal, locale and viewport geometry',
    )
  } finally {
    await browser.close()
  }
}
