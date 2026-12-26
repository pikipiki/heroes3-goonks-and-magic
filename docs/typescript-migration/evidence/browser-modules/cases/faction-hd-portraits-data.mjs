export default function* factionPortraitCases() {
  yield ['every portrait in order', (module) => Object.entries(module.default)]
  yield ['eighth tier sheets', (module) => module.eighthTierSheets]
}
