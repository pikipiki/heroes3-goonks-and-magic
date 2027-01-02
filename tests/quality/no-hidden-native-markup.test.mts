import { Linter } from 'eslint'
import { expect, it } from 'vitest'
import noHiddenNativeMarkup from './no-hidden-native-markup.mts'

const linter = new Linter()
const ruleId = 'goonk/no-hidden-native-markup'
const config: Linter.Config = {
  plugins: {
    goonk: { rules: { 'no-hidden-native-markup': noHiddenNativeMarkup } },
  },
  rules: { [ruleId]: 'error' },
}

it.each([
  'panel.innerHTML = "<article hidden>Inactive</article>"',
  'panel["outer" + "HTML"] = "<aside HIDDEN=\'false\'></aside>"',
  'const markup = "<p style=\'color: red; DISPLAY: NONE\'></p>"; panel.innerHTML += markup',
  'panel.innerHTML = active ? "<p>Open</p>" : "<div hidden></div>"',
  'panel.innerHTML = active ? "<p hidden></p>" : "<div>Open</div>"',
  'panel.innerHTML = active && "<aside hidden></aside>"',
  'panel.innerHTML = "<aside hidden></aside>" || markup',
  'panel.innerHTML = unknownMarkup || "<aside hidden></aside>"',
  'panel.insertAdjacentHTML("beforeend", "<p style=\'visibility: hidden\'></p>")',
  'panel.setHTML("<aside hidden></aside>")',
  'panel.setHTMLUnsafe("<p style=\'content-visibility: hidden\'></p>")',
  'import {renderMarkup as renderPanel} from "./ui/render.mjs"; renderPanel(panel, "<p hidden></p>")',
  'import {renderMarkup} from "./ui/render.mjs"; const output = renderMarkup; output(panel, "<p hidden></p>")',
])('rejects static markup masking in %s', (source) => {
  expect(linter.verify(source, config)).toEqual([
    expect.objectContaining({ ruleId }),
  ])
})

it.each([
  'panel.innerHTML = "<p aria-hidden=\'true\'>Decorative</p>"',
  "panel.innerHTML = \"<input type='hidden' value='transfer'>\"",
  'panel.innerHTML = "<p title=\'hidden\'>The word hidden</p>"',
  'panel.innerHTML = "display: none"',
  'panel.innerHTML = "<!-- <div hidden></div> -->"',
  'panel.innerHTML = "<style>.message { color: red }</style><p>Visible</p>"',
  'panel.innerHTML = "<p style=\'--label: display: none; color: red\'></p>"',
  'panel.innerHTML = "<p style=\'color: red; display: flex\'></p>"',
  'panel.innerHTML = show ? "<div>Visible</div>" : ""',
  'panel.innerHTML = false ? "<div hidden></div>" : "<div>Visible</div>"',
  'panel.innerHTML = null',
  'panel.innerHTML = markup',
  'panel.append("<p hidden></p>")',
  'panel.setHTML(...argumentsList)',
  'panel.setHTML()',
  'const inspect = renderMarkup; inspect(panel, "<p hidden></p>")',
  'import {inspect as renderMarkup} from "./report.mjs"; renderMarkup(panel, "<p hidden></p>")',
  'panel[property] = "<aside hidden></aside>"',
  'import {"renderMarkup" as output} from "./report.mjs"; output(panel, "<p hidden></p>")',
  'import report from "./report.mjs"; report(panel, "<p hidden></p>")',
  'const output = () => "<p hidden></p>"; output()',
  'const first = second; const second = first; first(panel, "<p hidden></p>")',
  'const unrelated = "<article hidden></article>"; console.log(unrelated)',
])('permits inert, accessible or unclassified markup in %s', (source) => {
  expect(linter.verify(source, config)).toEqual([])
})
