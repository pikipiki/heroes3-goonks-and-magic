const inputs = [
  '<input type="hidden" name="a">',
  '<input data-mui-field>',
  '<input aria-hidden="true">',
  '<label>Pick<input type="checkbox"></label>',
  '<input type="radio" name="r">',
  '<input type="range">',
  '<textarea></textarea>',
  '<input type="number">',
  '<span class="hall-quantity"><button>-</button><input type="number"><button>+</button></span>',
  '<span class="market-stepper"><button>-</button><input></span>',
  '<span class="deployment-quantity-tools"><input><button class="primary">All</button></span>',
  '<span class="amount-row"><input></span>',
  '<span class="army-transfer-tools"><input></span>',
  '<span class="exchange-quantity"><input></span>',
  '<span class="mobile-recruit-amount"><input></span>',
  '<span class="MuiInputBase-root"><input></span>',
  '<label>Size<select><option>1</option><option>2</option></select></label>',
  '<details><summary>More</summary>Text</details>',
]
const choices = [
  'data-choice-value="1"',
  'data-hero-slot="1"',
  'data-campaign-bonus="1"',
  'data-variant="1"',
  'data-dialog-choice="1"',
  'data-dialog-info="1"',
  'data-family-select="1"',
  'data-tile-value="1"',
  'data-spell="1"',
  'data-guild-spell="1"',
  'data-progression-choice="1"',
  'class="army-troop"',
  'class="hero-army-slot"',
  'class="hall-form"',
  'class="building-card"',
  'class="lobby-choice-card"',
  'class="spell-tile"',
  'class="progression-offer"',
  'class="army-upgrade-all"',
  'class="MuiAccordionSummary-root"',
  'class="MuiTab-root"',
  'class="MuiStepButton-root"',
  'class="ui-icon-button"',
  'class="material-select-trigger"',
  'class="primary"',
  'data-hero-cancel',
  'data-hero-move',
  'class="back"',
]
const buttons = [
  ...choices.map((attributes) => `<button ${attributes}>Go</button>`),
  '<div class="market-grid"><button>Wood</button></div>',
  '<div class="ui-popup"><button data-school="1">Fire</button><button>Go</button></div>',
  '<button data-hero-cancel>Annuler</button>',
  '<button data-hero-move>Move</button>',
  '<button>Retour</button>',
]
const tabNames = [
  'data-hero-tab',
  'data-school',
  'data-building-tab',
  'data-guild-level',
]

const tab = (name, { next }) =>
  `<button ${name}="${next(9)}" ${next(3) ? '' : 'aria-pressed="true"'} ${next(5) ? '' : 'disabled'}>Tab</button>`

export function drawTabs(random) {
  const { next, pick } = random
  const name = pick(tabNames)
  const tabs = Array.from({ length: next(4) + 1 }, () => tab(name, random))
  const other = next(4) ? '' : '<button>Other</button>'
  const holder = next(8) ? 'tabs' : 'tabs MuiTabs-root'
  return `<div class="${holder}">${tabs.join('')}${other}</div>`
}

export const drawControls = (random) =>
  Array.from({ length: 12 }, () =>
    random.next(4)
      ? random.pick(random.next(2) ? inputs : buttons)
      : drawTabs(random),
  ).join('')

const commands = [
  'move',
  'heroes',
  'endturn',
  'towns',
  'hero-exchange',
  'build',
  'back',
  'spells',
  'defend',
]

export const drawCommands = ({ next }) =>
  commands
    .filter(() => next(3))
    .map(
      (name) =>
        `<button data-ui="${name}" ${next(8) ? '' : 'hidden'}>${name}</button>`,
    )
    .join('')

const mithril = '<button data-mithril-open>Mithril</button>'

export const drawApp = (
  random,
) => `<main id="app-frame"><div id="mobile-app" data-mode="map">
<div class="scene-tools" data-box="[0,0,80,40]"><button>+</button>${random.next(2) ? mithril : ''}</div>
<div id="mobile-overview" data-box="[90,10,60,60]"></div>
<nav class="mobile-nav">${drawCommands(random)}</nav></div></main>`

export const addMithril = mithril
