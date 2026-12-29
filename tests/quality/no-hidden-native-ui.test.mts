import { Linter } from 'eslint'
import { expect, it } from 'vitest'
import noHiddenNativeUi from './no-hidden-native-ui.mjs'

const linter = new Linter()
const config: Linter.Config = {
  plugins: { goonk: { rules: { 'no-hidden-native-ui': noHiddenNativeUi } } },
  rules: { 'goonk/no-hidden-native-ui': 'error' },
}

it.each([
  'panel.hidden = true',
  'panel.hidden = !active',
  'const name = "hid" + "den"; panel[name] = loading',
  'panel.setAttribute("hidden", false)',
  'panel.toggleAttribute("hidden")',
  'panel.toggleAttribute("hidden", !visible)',
  'panel.style.display = "none"',
  'panel.style.visibility = active ? "visible" : "hidden"',
  'panel.style.contentVisibility = active && "hidden"',
  'panel.style.setProperty("content-visibility", "hidden")',
  'panel["style"].setProperty("display", fallback || "none")',
  'panel.style.cssText = "color: red; DISPLAY : NONE !important"',
  'panel.style = "content-visibility: hidden"',
  'panel.setAttribute("STYLE", active ? "display: grid" : "visibility: hidden")',
  'panel.setAttribute("sty" + "le", `display: ${"none"}`)',
])('rejects native DOM masking in %s', (source) => {
  expect(linter.verify(source, config)).toEqual([
    expect.objectContaining({ ruleId: 'goonk/no-hidden-native-ui' }),
  ])
})

it.each([
  'panel.hidden = false',
  'panel.toggleAttribute("hidden", false)',
  'panel.removeAttribute("hidden")',
  'panel.style.display = active ? "flex" : ""',
  'panel.style.display = false ? "none" : "flex"',
  'panel.style.setProperty("display", kind)',
  'panel.style.setProperty(...properties)',
  'panel.setAttribute("aria-hidden", "true")',
  'panel.setAttribute(attributeName, value)',
  'panel.setAttribute("style", styleFromTheme)',
  'panel.style.cssText = "display: grid; --label: \'display: none\'"',
  'panel.style.cssText = "invalid style declaration"',
  'const record = { hidden: true }; document.hidden',
  'let visible = false; visible = true; renderVisible(panel)',
  'owner.removeChild(panel)',
])('permits DOM state reads, removal and styles in %s', (source) => {
  expect(linter.verify(source, config)).toEqual([])
})
