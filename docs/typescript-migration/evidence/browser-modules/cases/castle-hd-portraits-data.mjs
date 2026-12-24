export default function* castlePortraitCases() {
  yield ['every portrait in order', (module) => Object.entries(module.default)]
}
