import { Linter } from 'eslint'
import { expect, it } from 'vitest'
import noHiddenNativeTemplate from './no-hidden-native-template.mjs'

const linter = new Linter()
const ruleId = 'goonk/no-hidden-native-template'
const config: Linter.Config = {
  plugins: {
    goonk: { rules: { 'no-hidden-native-template': noHiddenNativeTemplate } },
  },
  rules: { [ruleId]: 'error' },
}

it.each<
  | 'panel.innerHTML = `<button ${loading ? "hidden" : ""}>${label}</button>`'
  | 'panel.innerHTML = `<button ${loading ? "" : "hidden"}>Open</button>`'
  | 'panel.innerHTML = `<button ${loading && "hidden"}>Open</button>`'
  | 'panel.innerHTML = `<button ${loading || "hidden"}>Open</button>`'
  | 'panel.setHTML(`<aside style="color: red; ${active ? "" : "display: none"}">${body}</aside>`)'
  | 'panel.setHTML(`<aside style="visibility: ${active ? "visible" : "hidden"}">${body}</aside>`)'
  | 'panel.setHTML(`<aside hidden>${body}</aside>`)'
  | 'panel.innerHTML = ready && `<aside style="visibility: ${mode ? "visible" : "hidden"}"></aside>`'
  | 'import {renderMarkup as renderPanel} from "./ui/render.mjs"; renderPanel(panel, `<p ${expanded ? "" : "hidden"}>Text</p>`)'
>([
  'panel.innerHTML = `<button ${loading ? "hidden" : ""}>${label}</button>`',
  'panel.innerHTML = `<button ${loading ? "" : "hidden"}>Open</button>`',
  'panel.innerHTML = `<button ${loading && "hidden"}>Open</button>`',
  'panel.innerHTML = `<button ${loading || "hidden"}>Open</button>`',
  'panel.setHTML(`<aside style="color: red; ${active ? "" : "display: none"}">${body}</aside>`)',
  'panel.setHTML(`<aside style="visibility: ${active ? "visible" : "hidden"}">${body}</aside>`)',
  'panel.setHTML(`<aside hidden>${body}</aside>`)',
  'panel.innerHTML = ready && `<aside style="visibility: ${mode ? "visible" : "hidden"}"></aside>`',
  'import {renderMarkup as renderPanel} from "./ui/render.mjs"; renderPanel(panel, `<p ${expanded ? "" : "hidden"}>Text</p>`)',
])('rejects masking assembled inside native HTML in %s', (source) => {
  expect(linter.verify(source, config)).toEqual([
    expect.objectContaining({ ruleId }),
  ])
})

it.each([
  'panel.setHTML()',
  'panel.setHTML(...argumentsList)',
  'panel.innerHTML = markup',
  'panel.innerHTML = ready ? "<p hidden>covered by the static rule</p>" : ""',
  'panel.innerHTML = `<p ${true ? "hidden" : ""}>static</p>`',
  'panel.innerHTML = false ? `<p ${ready ? "hidden" : ""}>unreachable</p>` : ""',
  'panel.innerHTML = `<p ${busy ? "disabled" : ""}>${label}</p>`',
  'panel.innerHTML = `<p aria-hidden="${hidden ? "true" : "false"}">${label}</p>`',
  'panel.innerHTML = `<p title="${busy ? "hidden" : "visible"}">${label}</p>`',
  'panel.innerHTML = `<input type="${fieldType || "hidden"}" value="${id}">`',
  'panel.innerHTML = `<p ${attributePrefix}hidden>${label}</p>`',
  'panel.innerHTML = `<!-- ${state ? "<aside hidden></aside>" : ""} -->`',
  'const markup = `<p ${busy ? "hidden" : ""}>${label}</p>`',
])('permits other uses of interpolated strings in %s', (source) => {
  expect(linter.verify(source, config)).toEqual([])
})
