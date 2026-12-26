import {afterEach, describe, expect, it, vi} from 'vitest';
import {localeSession} from '../../web/locale-state.mjs';
import {commanderAbilityState, renderCommanderTree} from '../../web/commander-tree.mjs';
import {normalizeReturnControls, standardizeBackButtons} from '../../web/back-buttons.mjs';
import {denseTownBuildings, townBuildingLabel, wrapTownBuildingLabel} from '../../web/town-building-layout.mjs';

const componentMocks = vi.hoisted(() => ({
  dispose: vi.fn(),
  installScreenComponents: vi.fn(),
  refreshScreenComponents: vi.fn(),
}));

vi.mock('../../web/ui/components.mjs', () => ({
  installScreenComponents: componentMocks.installScreenComponents.mockImplementation(() => ({dispose: componentMocks.dispose})),
  refreshScreenComponents: componentMocks.refreshScreenComponents,
}));

vi.mock('../../web/ui/material-components.mjs', () => ({
  commanderSkillArt: (skillId) => `skill-${skillId}.png`,
}));

vi.mock('../../web/ui/mui-runtime.mjs', async () => {
  const { readMessage } = await import('../../src/i18n/messages');

  return { readMessage, showCommanderTree: vi.fn() };
});

function createMockDom(tagName) {
  const attributes = new Map();
  const children = [];

  return {
    tagName: tagName.toUpperCase(),
    className: '',
    children,
    setAttribute: (name, value) => attributes.set(name, value),
    getAttribute: (name) => attributes.get(name),
    append: (...nodes) => { children.push(...nodes); },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  localeSession.language = 'en';
  componentMocks.dispose.mockClear();
  componentMocks.installScreenComponents.mockClear();
});

describe('back-buttons', () => {
  it('installs and disposes screen components with explicit or default document body scope', () => {
    const fakeBody = {tagName: 'BODY'};

    vi.stubGlobal('document', {body: fakeBody});

    expect(normalizeReturnControls).toBe(componentMocks.refreshScreenComponents);

    const cleanupDefault = standardizeBackButtons();

    expect(componentMocks.installScreenComponents).toHaveBeenCalledWith(fakeBody);

    cleanupDefault();

    expect(componentMocks.dispose).toHaveBeenCalledTimes(1);

    const customScope = {tagName: 'SECTION'};
    const cleanupCustom = standardizeBackButtons(customScope);

    expect(componentMocks.installScreenComponents).toHaveBeenCalledWith(customScope);

    cleanupCustom();

    expect(componentMocks.dispose).toHaveBeenCalledTimes(2);
  });
});

describe('commander-tree', () => {
  it('classifies ability states and renders filterable specialization trees in EN and FR', async () => {
    const head = createMockDom('head');

    vi.stubGlobal('document', {createElement: createMockDom, head});
    vi.resetModules();

    const freshTree = await import('../../web/commander-tree.mjs');

    expect(head.children).toHaveLength(1);

    const tree = {
      masterRank: 4,
      maxRank: 5,
      selectedSkill: 10,
      skills: [
        {id: 0, name: 'Attack', rank: 4, selectable: true},
        {id: 1, name: 'Defense', rank: 4, selectable: false},
        {id: 2, name: 'Health', rank: 2, selectable: true},
        {id: 9, name: 'Custom', rank: 1, selectable: false},
      ],
      abilities: [
        {id: 10, name: '', requires: [0, 1], learned: false, selectable: true, description: 'Strike Title\nDeals extra damage'},
        {id: 11, name: 'Learned Power', requires: [0, 2], learned: true, selectable: false, description: ''},
        {id: 12, name: '', requires: [0, 1], learned: false, selectable: false, description: 'Single line effect'},
        {id: 13, name: 'Locked Power', requires: [2, 99], learned: false, selectable: false, description: 'Locked'},
        {id: 14, name: 'Selectable Two', requires: [0, 2], learned: false, selectable: true, description: 'Pick me'},
        {id: 15, name: 'Locked Same', requires: [2, 99], learned: false, selectable: false, description: 'Locked tie'},
      ],
    };

    expect(commanderAbilityState(tree.abilities[1], tree)).toBe('learned');
    expect(commanderAbilityState(tree.abilities[2], tree)).toBe('ready');
    expect(commanderAbilityState(tree.abilities[3], tree)).toBe('locked');
    expect(commanderAbilityState({requires: [99], learned: false}, tree)).toBe('locked');

    const filters = [];
    const selections = [];

    localeSession.language = 'en';

    const rootEn = freshTree.renderCommanderTree(tree, [], {
      filter: null,
      expanded: [10],
      masteryOpen: true,
      onFilter: (value) => filters.push(value),
      onSelect: (value) => selections.push(value),
    });

    const { showCommanderTree } = await import('../../web/ui/mui-runtime.mjs');
    const [mountedEn, viewEn] = showCommanderTree.mock.lastCall;

    expect(mountedEn).toBe(rootEn);
    expect(viewEn.toolbar.options.map(({value}) => value)).toEqual(['all', '0', '1', '2', '9']);
    expect(viewEn.masteryOpen).toBe(true);
    expect(viewEn.expanded).toEqual([10]);
    expect(viewEn.abilities.map(({abilityId}) => abilityId)).toEqual([10, 14, 12, 11, 13, 15]);
    expect(viewEn.abilities[0]).toMatchObject({title: 'Strike Title', effect: 'Deals extra damage'});
    expect(viewEn.abilities[2]).toMatchObject({title: 'Attack + Defense', effect: 'Single line effect'});
    expect(viewEn.abilities[3]).toMatchObject({title: 'Learned Power', effect: '', state: 'learned'});
    viewEn.toolbar.onFilter(0);
    viewEn.toolbar.onFilter(null);
    viewEn.onSelect(viewEn.skills[0].choice.choiceId);
    viewEn.onSelect(viewEn.abilities[0].choice.choiceId);

    expect(filters).toEqual([0, null]);
    expect(selections).toEqual([0, 10]);

    localeSession.language = 'fr';

    const rootFr = renderCommanderTree({...tree, selectedSkill: 0}, [], {filter: 0});
    const [mountedFr, viewFr] = showCommanderTree.mock.lastCall;

    expect(mountedFr).toBe(rootFr);
    expect(rootFr.getAttribute('aria-label')).toBe('Arbre de spécialisation du commandant');
    expect(viewFr.toolbar.selected).toBe('0');
    expect(viewFr.toolbar.filterLabel).toBe('Filtrer les capacités');
    expect(viewFr.skills[0]).toMatchObject({name: 'Attaque', choice: {selected: true}});
    expect(viewFr.abilities.map(({abilityId}) => abilityId)).toEqual([10, 14, 12, 11]);
    expect(viewFr.toolbar.onFilter(null)).toBeUndefined();
    expect(viewFr.onSelect(viewFr.skills[0].choice.choiceId)).toBeUndefined();
    expect(viewFr.onSelect(viewFr.abilities[0].choice.choiceId)).toBeUndefined();
  });

  it('keeps unknown unnamed skills and missing ability descriptions readable', async () => {
    const head = createMockDom('head');
    vi.stubGlobal('document', {createElement: createMockDom, head});
    const { showCommanderTree } = await import('../../web/ui/mui-runtime.mjs');
    const tree = {skills: [{id: 99, rank: 0}], abilities: [{id: 16, requires: [99]}], maxRank: 5, masterRank: 4};

    renderCommanderTree(tree, []);
    const [, view] = showCommanderTree.mock.lastCall;

    expect(view.skills[0].name).toBe('');
    expect(view.abilities[0]).toMatchObject({title: '', effect: '', state: 'locked'});
  });
});

describe('town-building-layout', () => {
  it('computes localized building labels, wraps captions, and packs dense town layouts', () => {
    expect(townBuildingLabel({label: 'Custom'}, 'castle')).toBe('Custom');
    expect(townBuildingLabel({name: 'Named'}, 'castle')).toBe('Named');
    expect(townBuildingLabel({key: 'core:mageGuild1'}, 'castle', 'fr')).toBe('Guilde');
    expect(townBuildingLabel({key: 'mageGuild1'}, 'castle', 'en')).toBe('Mage guild');
    expect(townBuildingLabel({key: 'dwellingUp2Lvl7'}, 'castle', 'fr')).toBe('Troupes 7');
    expect(townBuildingLabel({key: 'dwellingLvl1'}, 'castle', 'en')).toBe('Troops 1');
    expect(townBuildingLabel({key: 'special1'}, 'goonk', 'fr')).toBe('Phare');
    expect(townBuildingLabel({key: 'special1'}, 'goonk', 'en')).toBe('Lighthouse');
    expect(townBuildingLabel({key: 'special2'}, 'goonk', 'fr')).toBe('Écuries');
    expect(townBuildingLabel({key: 'special2'}, 'goonk', 'en')).toBe('Stables');
    expect(townBuildingLabel({key: 'special3'}, 'goonk', 'fr')).toBe('Taverne');
    expect(townBuildingLabel({key: 'special3'}, 'goonk', 'en')).toBe('Tavern');
    expect(townBuildingLabel({key: 'special4'}, 'goonk', 'en')).toBe('special4');
    expect(townBuildingLabel({key: 'tavern'}, 'castle', 'fr')).toBe('Taverne');
    expect(townBuildingLabel({key: 'customKey'}, 'castle', 'en')).toBe('customKey');
    expect(townBuildingLabel({}, 'castle', 'en')).toBe('');

    expect(wrapTownBuildingLabel('Short', 100)).toEqual(['Short']);
    expect(wrapTownBuildingLabel('Superlongword next', 30)).toEqual(['Superlongword', 'next']);
    expect(wrapTownBuildingLabel('One Two Three', 20)).toEqual(['One', 'Two', 'Three']);
    expect(wrapTownBuildingLabel('', 20)).toEqual(['']);

    const buildings = [
      {key: 'tavern', artKey: 'tavern', w: 120, h: 90},
      {key: 'fort', artKey: 'fort', w: 150, h: 110},
      {key: 'marketplace', artKey: 'missing', w: 90, h: 70, layoutLabels: ['Market', 'Marché']},
      {key: 'mageGuild1', artKey: 'mageGuild1', w: 80, h: 120},
      {key: 'blacksmith', artKey: 'blacksmith', w: 70, h: 60},
      {key: 'shipyard', artKey: 'shipyard', w: 110, h: 75},
      {key: 'resourceSilo', artKey: 'resourceSilo', w: 65, h: 65},
      {key: 'grail', artKey: 'grail', w: 75, h: 95},
    ];
    const packed = denseTownBuildings(400, 320, buildings, 'castle', 'fr');

    expect(packed).toHaveLength(8);
    expect(packed[0].hit.w).toBeGreaterThanOrEqual(60);

    const tight = denseTownBuildings(260, 220, buildings, 'castle', 'en', (text) => text.length * 5);

    expect(tight).toHaveLength(8);

    const equalBoxes = Array.from({length: 12}, (unused, index) => ({
      key: `dwellingLvl${(index % 7) + 1}`,
      artKey: 'missing',
      w: 60 + (index % 4) * 15,
      h: 40 + (index % 3) * 15,
    }));

    expect(denseTownBuildings(340, 260, equalBoxes, 'castle', 'en')).toHaveLength(12);

    const lShape = [
      {key: 'fort', artKey: 'missing', w: 90, h: 90},
      {key: 'tavern', artKey: 'missing', w: 90, h: 40},
      {key: 'blacksmith', artKey: 'missing', w: 40, h: 90},
      {key: 'grail', artKey: 'missing', w: 120, h: 55},
      {key: 'shipyard', artKey: 'missing', w: 70, h: 70},
      {key: 'marketplace', artKey: 'missing', w: 80, h: 60},
    ];

    expect(denseTownBuildings(260, 220, lShape, 'castle', 'en')).toHaveLength(6);
    expect(denseTownBuildings(200, 200, lShape, 'castle', 'en')).toHaveLength(6);

    const impossible = denseTownBuildings(40, 40, buildings, 'castle', 'en');

    expect(impossible).toHaveLength(8);
  });
});
