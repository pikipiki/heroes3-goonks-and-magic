import { Linter } from 'eslint'
import { expect, it } from 'vitest'
import nativeMarkupRule from './no-hidden-native-markup.mjs'
import nativeUiRule from './no-hidden-native-ui.mts'
import reactUiRule from './no-hidden-react-ui.mjs'

const linter = new Linter()
const rules = {
  'native-markup': nativeMarkupRule,
  'native-ui': nativeUiRule,
  'react-ui': reactUiRule,
}

function check(
  rule: keyof typeof rules,
  source: string,
  expected: boolean,
): void {
  const ruleId = `quality/${rule}`
  const config: Linter.Config = {
    files: ['**/*.jsx'],
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { quality: { rules } },
    rules: { [ruleId]: 'error' },
  }
  const diagnostics = linter.verify(source, config, { filename: 'probe.jsx' })

  expect(diagnostics).toEqual(
    expected ? [expect.objectContaining({ ruleId, messageId: 'hide' })] : [],
  )
}

it.each([
  [
    'import {renderMarkup} from "./renderer.mjs"; const first = renderMarkup; const second = first; second(panel, "<p hidden></p>")',
    true,
  ],
  [
    'import {renderMarkup} from "./renderer.mjs"; function show(renderMarkup) { renderMarkup(panel, "<p hidden></p>") }',
    false,
  ],
  ['const markup = "<p hidden></p>"; let copy; copy = markup;', false],
  ['panel.innerHTML = (active ? "<p hidden></p>" : unknown) ?? fallback', true],
  ['panel.innerHTML = (active && "<p hidden></p>") || fallback', true],
  ['panel.innerHTML = visible ?? "<p>Open</p>"', false],
  ['panel.insertAdjacentHTML("beforeend", ...fragments)', false],
  ['panel.insertAdjacentHTML("beforeend")', false],
  ['panel.innerHTML = 42', false],
  [
    'import * as renderer from "./renderer.mjs"; renderer.log(panel, "<p hidden></p>")',
    false,
  ],
])('characterizes native markup ownership for %s', (source, expected) => {
  check('native-markup', source, expected)
})

it.each([
  ['panel.style.visibility = (enabled ? "hidden" : fallback) || current', true],
  [
    'panel.style.visibility = enabled && (selected ? "hidden" : fallback)',
    true,
  ],
  ['panel.style.visibility = enabled ? fallback : "visible"', false],
  ['panel.setAttribute("style", enabled && "display: none")', true],
  ['panel.setAttribute("style")', false],
  ['panel.setAttribute("style", ...extraAttributes)', false],
  ['panel.setAttribute(24, "display: none")', false],
  ['panel.style.setProperty("display", enabled ? "none" : fallback)', true],
  ['panel.style.setProperty("display")', false],
  ['panel.style.setProperty(24, "none")', false],
  ['settings.setProperty("display", "none")', false],
  ['panel.toggleAttribute("hidden", 0)', false],
  ['showAttributes("hidden", true)', false],
])('characterizes native visibility changes for %s', (source, expected) => {
  check('native-ui', source, expected)
})

it.each([
  ['const panel = <Box {...null} />;', false],
  ['const panel = <Box {...3} />;', false],
  ['const panel = <Box {...unknownProps} />;', false],
  ['const props = {hidden: null}; const panel = <Box {...props} />;', false],
  [
    'const props = {hidden: false, style: {visibility: "visible"}}; const panel = <Box {...props} />;',
    false,
  ],
  [
    'const props = {hidden: false, style: {visibility: "hidden"}}; const panel = <Box {...props} />;',
    true,
  ],
  [
    'const panel = <Box {...(active ? {hidden: false} : {hidden: true})} />;',
    true,
  ],
  [
    'const panel = <Box {...(active ? null : {sx: {display: "none"}})} />;',
    true,
  ],
  [
    'const panel = <Box {...(active ? {sx: {display: "flex"}} : undefined)} />;',
    false,
  ],
  ['const panel = <Box sx={{display: false ? "none" : "flex"}} />;', false],
  [
    'const style = {display: "none"}; const picker = <Input type="file" sx={style} />;',
    false,
  ],
  [
    'const props = {sx: {display: "none"}}; const picker = <Input type="file" {...props} />;',
    false,
  ],
  [
    'const props = {style: {visibility: "hidden"}}; const picker = <Input type="file" {...props} />;',
    true,
  ],
  ['const panel = <Box sx={{...{display: "none"}}} />;', true],
  ['const panel = <Box sx={{...unknownStyle}} />;', false],
])('characterizes React visibility for %s', (source, expected) => {
  check('react-ui', source, expected)
})
