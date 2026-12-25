import '../../dom-environment.mjs'

type Facade = Readonly<Record<string, unknown>>
type FacadeCase = (facade: Facade, address: string) => Promise<unknown>

const EXPORTS: Readonly<Record<string, readonly string[]>> = {
  './primitives.mjs': [
    'radioChoicesMarkup',
    'buttonMarkup',
    'iconButtonMarkup',
    'screenHeaderMarkup',
    'actionDockMarkup',
    'noticeMarkup',
    'decorateButton',
    'uiText',
    'escapeUI',
  ],
  './action-dock.mjs': ['useActionDock'],
  './menu.mjs': ['createPopupMenu'],
  './screen.mjs': [
    'useScreenComponents',
    'applyScreenComponents',
    'refreshScreenComponents',
    'installScreenComponents',
  ],
  '../material-select.mjs': ['createMaterialSelects'],
  './controls.mjs': [
    'useChoiceTile',
    'useTabs',
    'useQuantityStepper',
    'useScreenControls',
    'useNavigation',
    'placeMithrilAction',
    'dismissMithrilAction',
  ],
  './data-display.mjs': ['resourceCostMarkup', 'statGridMarkup'],
  './hero-summary.mjs': ['useHeroSummary'],
}

function isFacade(value: unknown): value is Facade {
  return typeof value === 'object' && value !== null
}

async function sourceIdentity(
  facade: Facade,
  address: string,
): Promise<unknown> {
  const identities: [string, boolean, string][] = []
  for (const [modulePath, names] of Object.entries(EXPORTS)) {
    const source: unknown = await import(new URL(modulePath, address).href)
    if (!isFacade(source)) {
      throw new Error(`Fixture could not load ${modulePath}`)
    }

    for (const name of names) {
      identities.push([
        name,
        facade[name] === source[name],
        typeof facade[name],
      ])
    }
  }

  return { names: Object.keys(facade), identities }
}

async function extendedFacade(
  facade: Facade,
  address: string,
): Promise<unknown> {
  const extended: unknown = await import(
    new URL('./material-components.mjs', address).href
  )
  if (!isFacade(extended)) {
    throw new Error('Fixture could not load the extended MUI facade')
  }

  return Object.entries(facade).map(([name, value]) => [
    name,
    extended[name] === value,
  ])
}

export default function componentsCases(): Iterable<
  readonly [string, FacadeCase]
> {
  return [
    [
      're-exports every original function with its original identity',
      sourceIdentity,
    ],
    [
      'the extended Material facade inherits the same function references',
      extendedFacade,
    ],
  ]
}
