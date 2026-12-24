import { onStage } from '../../dom-inputs.mjs'

const pages = [
  '<div id="storage-manager"></div>',
  '<div class="campaign-media-viewer"></div>',
  '<div class="session-recovery"></div>',
  '<div class="mobile-menu" data-kind="lobby"></div>',
  '<div class="mobile-menu" data-kind="load"></div>',
  '<div class="mobile-menu" data-kind="home"></div>',
  '<div class="mobile-sheet"></div>',
  '<dialog class="lobby-picker"></dialog>',
  '<dialog id="game-menu"></dialog>',
  '<div class="progression-page"></div>',
  '<div class="creature-presentation"></div>',
  '<div class="mobile-spellbook"></div>',
  '<div class="mobile-mage-guild"></div>',
  '<div class="town-service"></div>',
  '<div class="dialog-presentation" data-kind="commander"></div>',
  '<div class="dialog-presentation"></div>',
  '<div class="market-page"></div>',
  '<div class="hero-equipment-page"></div>',
  '<div class="hero-exchange-page"></div>',
  '<div class="online-login"></div>',
  '<div class="online-lobby"></div>',
  '<div class="campaign-setup"></div>',
  '<div class="mobile-tavern"></div>',
  '<div class="battle-result"></div>',
  '<div class="mithril-panel"></div>',
  '<div class="cave-builder"><section></section></div>',
  '<dialog></dialog>',
  '<dialog class="mobile-sheet mobile-tavern"></dialog>',
  '<div class="none"></div>',
]

const contractsOf = (module, markup) =>
  onStage(markup, (stage) =>
    [...stage.querySelectorAll('*')].map((element) => [
      module.screenContract(element),
      module.screenContracts.indexOf(module.screenContract(element)),
      element.matches(module.screenSelector),
    ]),
  )

export default function* contractsCases() {
  yield ['table', (module) => [module.screenContracts, module.screenSelector]]
  for (const page of pages) yield [page, (module) => contractsOf(module, page)]
}
