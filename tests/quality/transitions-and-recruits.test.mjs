import {afterEach, describe, expect, it, vi} from 'vitest';
import {localeSession} from '../../web/locale-state.mjs';
import {createHeroTransition, creaturePreviewsReady, opensMobileWindow} from '../../web/hero-transition.mjs';
import {mapTwoClicks, setMapTwoClicks} from '../../web/map-click-preferences.mjs';
import {townActionIcon, townWarMachineIcon, warmTownActionIcons} from '../../web/town-action-icons.mjs';
import {createWeeklyRecruits} from '../../web/weekly-recruits.mjs';

vi.mock('../../web/ui/material-components.mjs', async () => ({
  escapeUI: (await vi.importActual('../../web/ui/primitives.mjs')).escapeUI,
  renderMarkup(target, markup) {
    target.innerHTML = markup;
    target.selector = markup.includes('<select>')
      ? {
          value: '',
          focused: false,
          listeners: new Map(),
          addEventListener(name, handler) {
            this.listeners.set(name, handler);
          },
          matches: (selector) => selector === 'select',
          focus() {
            this.focused = true;
          },
        }
      : null;
  },
}));

vi.mock('../../web/creature-portraits.mjs', () => ({
  creaturePortrait: (unit) => `<img data-creature="${unit.name}">`,
}));

afterEach(() => {
  vi.unstubAllGlobals();
  localeSession.language = 'en';
});

describe('hero-transition', () => {
  it('detects mobile window commands, preview readiness, and transition frame gating', () => {
    expect(opensMobileWindow(5)).toBe(true);
    expect(opensMobileWindow(14, 0)).toBe(true);
    expect(opensMobileWindow(14, 1)).toBe(false);
    expect(opensMobileWindow(62, 17)).toBe(true);
    expect(opensMobileWindow(99)).toBe(false);

    expect(creaturePreviewsReady({mode: 'map'})).toBe(true);
    expect(creaturePreviewsReady({mode: 'fort'})).toBe(true);
    expect(creaturePreviewsReady({mode: 'fort', fortSelectedId: 7, previewUnits: []}, new Set())).toBe(false);
    expect(creaturePreviewsReady({mode: 'fort', fortSelectedId: 7, previewUnits: [{id: 7, previewAtlas: true, previewKey: 'k'}]}, new Set(['k']))).toBe(true);
    expect(creaturePreviewsReady({mode: 'recruit', previewUnits: [{id: 3, previewAtlas: true}]}, new Set([3]))).toBe(true);
    expect(creaturePreviewsReady({mode: 'recruit', previewUnits: [{id: 3, previewAtlas: false}]})).toBe(true);

    let currentTime = 0;
    let isReady = false;
    const applied = [];
    const transition = createHeroTransition((next) => applied.push(next), {
      now: () => currentTime,
      timeout: 1000,
      ready: () => isReady,
    });

    expect(transition.pending).toBe(false);
    expect(transition.frame()).toBe(false);

    transition.begin('map');
    transition.begin('map');

    expect(transition.pending).toBe(true);
    expect(transition.frame()).toBe(true);

    transition.receive({mode: 'map'}, 'map');

    expect(applied).toEqual([]);

    currentTime = 1200;

    expect(transition.frame()).toBe(false);

    transition.receive({mode: 'town'}, 'map');
    transition.receive({mode: 'town', tick: 2}, 'map');

    expect(transition.frame()).toBe(true);

    isReady = true;

    expect(transition.frame()).toBe(true);
    expect(transition.frame()).toBe(false);
    expect(applied).toEqual([{mode: 'town', tick: 2}]);

    isReady = false;
    transition.receive({mode: 'hero'}, 'town');
    currentTime = 2000;

    expect(transition.frame()).toBe(false);
    expect(applied.at(-1)).toEqual({mode: 'hero'});

    transition.receive({mode: 'unknown'}, 'hero');

    expect(applied.at(-1)).toEqual({mode: 'unknown'});

    const defaultTransition = createHeroTransition((next) => applied.push(next));

    defaultTransition.receive({mode: 'map'}, 'map');
    defaultTransition.receive({mode: 'map', openTownHall: true}, 'town');

    expect(applied.at(-1)).toMatchObject({openTownHall: true});

    defaultTransition.begin('town');

    expect(defaultTransition.pending).toBe(true);
  });
});

describe('map-click-preferences and town-action-icons', () => {
  it('persists map click preferences and warms embedded town action SVG icons', async () => {
    const store = new Map();
    const storage = {
      getItem: (itemKey) => (store.has(itemKey) ? store.get(itemKey) : null),
      setItem: (itemKey, itemValue) => store.set(itemKey, itemValue),
    };
    const broken = {
      getItem() {
        throw new Error('blocked');
      },
      setItem() {
        throw new Error('blocked');
      },
    };
    const events = [];

    vi.stubGlobal('localStorage', undefined);
    vi.stubGlobal('dispatchEvent', (event) => events.push(event.type));

    expect(mapTwoClicks()).toBe(false);
    expect(setMapTwoClicks(false)).toBe(false);
    expect(setMapTwoClicks(true, storage)).toBe(true);
    expect(mapTwoClicks(storage)).toBe(true);
    expect(setMapTwoClicks(false, broken)).toBe(false);
    expect(mapTwoClicks(broken)).toBe(false);

    vi.stubGlobal('dispatchEvent', undefined);

    expect(setMapTwoClicks(true, storage)).toBe(true);
    expect(events).toEqual(['goonk-map-click-preference', 'goonk-map-click-preference', 'goonk-map-click-preference']);

    expect(townActionIcon('market')).toContain('data:image/svg+xml,');
    expect(townActionIcon('missing')).toBe(townActionIcon('hall'));
    expect(townWarMachineIcon({key: 'ammoCart'})).toBe(townActionIcon('ammo'));
    expect(townWarMachineIcon({key: 'firstAidTent'})).toBe(townActionIcon('tent'));
    expect(townWarMachineIcon({})).toBe(townActionIcon('ballista'));

    let imageIndex = 0;

    vi.stubGlobal('Image', class {
      set src(value) {
        this._src = value;

        const step = imageIndex++;

        if (step === 0) {
          this.decode = () => Promise.resolve();
          this.onload();
        } else if (step === 1) {
          this.onload();
        } else {
          this.onerror();
        }
      }
    });
    await warmTownActionIcons();
    await warmTownActionIcons();
  });
});

describe('createWeeklyRecruits', () => {
  it('renders loading, empty, single-town, and multi-town weekly recruits in FR and EN', () => {
    const body = {
      innerHTML: '',
      scrollTop: 12,
      selector: null,
      contains: (node) => node !== null && node === body.selector,
      querySelector: (selector) => (selector === 'select' ? body.selector : null),
    };

    vi.stubGlobal('document', {activeElement: null});

    const panel = createWeeklyRecruits(body);

    localeSession.language = 'fr';
    panel.open({weeklyRecruitsReady: false});

    expect(body.innerHTML).toContain('Chargement des recrues…');

    panel.update({weeklyRecruitsReady: false});

    localeSession.language = 'en';
    panel.update({weeklyRecruitsReady: false});

    expect(body.innerHTML).toContain('Loading recruits…');

    panel.update({weeklyRecruitsReady: true, towns: []});

    expect(body.innerHTML).toContain('No towns under your control.');

    localeSession.language = 'fr';
    panel.update({weeklyRecruitsReady: true});

    expect(body.innerHTML).toContain('Aucune ville sous ton contrôle.');

    const singleTownState = {
      weeklyRecruitsReady: true,
      day: 3,
      towns: [{
        id: 1,
        name: 'Goonk <A>',
        weeklyRecruits: [
          {},
          {forms: []},
          {
            count: 5,
            growth: 3,
            summoned: true,
            forms: [
              {name: 'Piquier', built: true},
              {name: null, built: false},
            ],
          },
          {count: 2, growth: null, forms: [{name: 'Archer', built: true}]},
        ],
      }],
    };

    panel.open(singleTownState);

    expect(body.innerHTML).toContain('Goonk &lt;A&gt;');
    expect(body.innerHTML).toContain(
      '<aside data-ui-rail-context data-ui-header-calendar data-days="5" data-compact-title>',
    );
    expect(body.innerHTML).toContain('Portail d’invocation');
    expect(body.innerHTML).toContain('+3');
    expect(body.innerHTML).toContain('—');

    localeSession.language = 'en';

    const multiTownState = {
      weeklyRecruitsReady: true,
      armyTownId: 2,
      towns: [
        {id: 1, name: 'Castle', weeklyRecruits: [{count: 4, growth: 2, summoned: true, forms: [{name: 'Pikeman', built: false}]}]},
        {id: 2, name: 'Rampart'},
      ],
    };

    panel.open(multiTownState);

    expect(body.innerHTML).toContain('<select>');

    document.activeElement = body.selector;
    body.selector.value = '1';
    body.selector.listeners.get('change')();

    expect(body.innerHTML).toContain('Summoning portal');
    expect(body.selector.focused).toBe(true);

    localeSession.language = 'fr';
    panel.update(multiTownState);

    expect(body.innerHTML).toContain('Ville');
  });
});
