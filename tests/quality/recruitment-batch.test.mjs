import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createRecruitmentBatch} from '../../web/recruitment-batch.mjs';
import {localeSession} from '../../web/locale-state.mjs';
import {controlNetworkLimits, reachLimit} from './network-limit-fixture.mjs';

const uiMocks = vi.hoisted(() => ({
  useActionDock: vi.fn(),
  buttonMarkup: vi.fn(({label, attributes = ''}) => `<button ${attributes}>${label}</button>`),
}));

vi.mock('../../web/ui/material-components.mjs', async () => ({
  renderMarkup(target, markup) {
    target.innerHTML = markup;
  },
  createUIElement(tagName) {
    return createMockNode(tagName);
  },
  buttonMarkup: uiMocks.buttonMarkup,
  escapeUI: (await vi.importActual('../../web/ui/primitives.mjs')).escapeUI,
  useActionDock: uiMocks.useActionDock,
}));

function createMockNode(tagName) {
  const classes = new Set();
  const attributes = new Map();
  const children = [];
  let html = '';
  const node = {
    tagName: tagName.toUpperCase(),
    dataset: {},
    parentNode: null,
    children,
    disabled: false,
    textContent: '',
    classList: {
      add: (...names) => names.forEach((name) => classes.add(name)),
      contains: (name) => classes.has(name),
    },
    get innerHTML() {
      return html;
    },
    set innerHTML(value) {
      html = value;
      node.confirmButton = html.includes('data-ui="confirm-recruit-all"')
        ? {disabled: false, textContent: '', setAttribute: (key, val) => attributes.set(key, val), attributes}
        : null;
    },
    setAttribute: (key, value) => attributes.set(key, value),
    getAttribute: (key) => attributes.get(key),
    remove() {
      if (!node.parentNode) return;

      const index = node.parentNode.children.indexOf(node);

      if (index >= 0) node.parentNode.children.splice(index, 1);

      node.parentNode = null;
    },
    insertBefore(child, reference) {
      child.parentNode = node;

      const index = reference ? children.indexOf(reference) : -1;

      if (index >= 0) children.splice(index, 0, child);
      else children.push(child);

      return child;
    },
    querySelector(selector) {
      if (selector === ':scope>footer') return node.sheetFooter || null;

      if (selector === '[data-ui=confirm-recruit-all]') return node.confirmButton || null;

      return null;
    },
    closest(selector) {
      return selector === '.mobile-sheet' ? node.sheet || null : null;
    },
  };

  return node;
}

function makeFamilies(counts = [5, 1]) {
  return [
    {
      level: 0,
      count: counts[0],
      variants: [
        {id: 1, key: 'core:pikeman', name: 'Piquier', icon: 'p1', built: true},
        {id: 2, key: 'core:halberdier', name: 'Hallebardier <Elite>', icon: 'p2', built: true},
        {id: 3, key: 'core:unbuilt', name: 'Verrouillé', icon: 'p3', built: false},
      ],
    },
    {
      level: 1,
      count: counts[1],
      variants: [{id: 4, key: 'core:archer', name: 'Archer & "Tireur"', icon: 'a1', built: true}],
    },
    {
      level: 2,
      count: 3,
      variants: [{id: 5, key: 'core:griffin', name: 'Griffon', icon: 'g1', built: false}],
    },
  ];
}

function createHarness(initialState, language = 'fr') {
  localeSession.language = language;

  const root = Object.assign(new EventTarget(), {dataset: {}});
  const sheet = createMockNode('section');
  const existingFooter = createMockNode('footer');

  sheet.insertBefore(existingFooter, null);
  sheet.sheetFooter = existingFooter;

  const body = createMockNode('div');

  body.sheet = sheet;

  let currentState = initialState;
  const openedSheets = [];
  const commands = [];
  const batch = createRecruitmentBatch({
    root,
    body,
    getState: () => currentState,
    openSheet: (sheetName, title) => {
      root.dataset.sheet = sheetName;
      openedSheets.push({sheetName, title});
    },
    command: (code) => commands.push(code),
    portrait: (unit) => `<img data-unit="${unit.id}">`,
  });

  return {
    root,
    sheet,
    body,
    batch,
    openedSheets,
    commands,
    setState(nextState) {
      currentState = nextState;
    },
  };
}

let limits;

beforeEach(() => {
  limits = controlNetworkLimits();
  uiMocks.useActionDock.mockClear();
  uiMocks.buttonMarkup.mockClear();
});

afterEach(() => {
  vi.restoreAllMocks();
  localeSession.language = 'fr';
});

describe('createRecruitmentBatch', () => {
  it('opens confirmation with highest built evolutions and ignores invalid triggers', () => {
    const harness = createHarness({turn: false, mode: 'fort', fortFamilies: makeFamilies()});

    harness.root.dispatchEvent(new Event('goonk-recruit-all'));

    expect(harness.openedSheets).toEqual([]);

    harness.setState({turn: true, mode: 'fort', fortFamilies: makeFamilies([5, 1])});
    harness.root.dispatchEvent(new Event('goonk-recruit-all'));

    expect(harness.openedSheets).toEqual([{sheetName: 'recruit-all', title: 'Recruter toutes les créatures'}]);
    expect(harness.body.innerHTML).toContain('Hallebardier &lt;Elite&gt;');
    expect(harness.body.innerHTML).toContain('Archer &amp; &quot;Tireur&quot;');
    expect(harness.body.innerHTML).toContain('5 disponibles');
    expect(harness.body.innerHTML).toContain('1 disponible');
    expect(harness.body.innerHTML).not.toContain('Griffon');
    expect(uiMocks.useActionDock).toHaveBeenCalledOnce();
    expect(harness.sheet.children).toHaveLength(2);

    harness.batch.close();

    expect(harness.sheet.children).toHaveLength(1);

    harness.batch.close();
  });

  it('settles partial recruitment bursts after 350ms and renders singular/plural results in FR and EN', async () => {
    const harness = createHarness({turn: true, mode: 'fort', fortFamilies: makeFamilies([5, 1])}, 'fr');

    harness.batch.update({mode: 'fort', fortFamilies: makeFamilies([5, 1])});
    harness.batch.confirm();

    expect(harness.commands).toEqual([]);

    harness.root.dispatchEvent(new Event('goonk-recruit-all'));
    harness.batch.confirm();

    expect(harness.commands).toEqual([53]);

    harness.root.dispatchEvent(new Event('goonk-recruit-all'));
    harness.batch.confirm();

    expect(harness.commands).toEqual([53]);

    const partialOne = {turn: true, mode: 'fort', fortFamilies: makeFamilies([2, 1])};

    harness.setState(partialOne);
    harness.batch.update(partialOne);
    harness.batch.update(partialOne);

    const [firstSettle] = limits.slice(1);

    expect(harness.root.dataset.sheet).toBe('recruit-all');

    const partialTwo = {turn: true, mode: 'fort', fortFamilies: makeFamilies([2, 0])};

    harness.setState(partialTwo);
    harness.batch.update(partialTwo);

    expect(limits.map(({duration}) => duration)).toEqual([2200, 350, 350]);

    firstSettle.expire();
    await Promise.resolve();

    expect(harness.root.dataset.sheet).toBe('recruit-all');

    await reachLimit(limits, 350);

    expect(harness.root.dataset.sheet).toBe('recruitment-summary');
    expect(harness.openedSheets.at(-1)).toEqual({sheetName: 'recruitment-summary', title: 'Créatures recrutées'});
    expect(harness.body.innerHTML).toContain('3 recrutées · 2 disponibles');
    expect(harness.body.innerHTML).toContain('1 recrutée · 0 disponibles');
    expect(harness.sheet.children[0].innerHTML).toContain('Retour');
    expect(uiMocks.buttonMarkup).toHaveBeenLastCalledWith({
      label: 'Retour', attributes: 'data-ui="close-sheet"', variant: 'filled',
    });

    const english = createHarness({turn: true, mode: 'fort', fortFamilies: [{level: 0, count: 2, variants: [{id: 9, key: 'k', name: null, icon: 'i', built: true}]}]}, 'en');

    english.root.dispatchEvent(new Event('goonk-recruit-all'));
    english.batch.confirm();
    english.setState({turn: true, mode: 'fort', fortFamilies: [{level: 0, count: 1, variants: [{id: 9, key: 'k', name: null, icon: 'i', built: true}]}]});
    english.batch.update(english.root.dataset.sheet ? {mode: 'fort', fortFamilies: [{level: 0, count: 1}]} : {});
    await reachLimit(limits, 350);

    expect(english.openedSheets.at(-1)).toEqual({sheetName: 'recruitment-summary', title: 'Recruited creatures'});
    expect(english.body.innerHTML).toContain('1 recruited · 1 available');
  });
});

describe('createRecruitmentBatch fallbacks and aborts', () => {
  it('falls back to the 2200ms timer when stock is unchanged or after leaving fort temporarily', async () => {
    const unchanged = createHarness({turn: true, mode: 'fort', fortFamilies: makeFamilies([4, 2])});

    unchanged.root.dispatchEvent(new Event('goonk-recruit-all'));
    unchanged.batch.confirm();
    unchanged.batch.update({mode: 'fort', fortFamilies: makeFamilies([4, 2])});

    expect(limits.map(({duration}) => duration)).toEqual([2200]);
    expect(unchanged.root.dataset.sheet).toBe('recruit-all');

    unchanged.setState({turn: true, mode: 'fort'});
    await reachLimit(limits, 2200);

    expect(unchanged.root.dataset.sheet).toBe('recruitment-summary');
    expect(unchanged.body.innerHTML).toContain('0 recrutées · 4 disponibles');

    const deferred = createHarness({turn: true, mode: 'fort', fortFamilies: makeFamilies([3, 1])});

    deferred.root.dispatchEvent(new Event('goonk-recruit-all'));
    deferred.sheet.children[0].confirmButton = null;
    deferred.batch.confirm();
    deferred.setState({turn: true, mode: 'town', fortFamilies: makeFamilies([3, 1])});
    deferred.batch.update({mode: 'town'});
    await reachLimit(limits, 2200);

    expect(deferred.root.dataset.sheet).toBe('recruit-all');

    deferred.setState({turn: true, mode: 'fort', fortFamilies: []});
    deferred.batch.update({mode: 'fort'});
    await reachLimit(limits, 2200);

    expect(deferred.root.dataset.sheet).toBe('recruitment-summary');
  });

  it('aborts pending batches on menu/lobby/load transitions or if the sheet closes early', async () => {
    const aborted = createHarness({turn: true, mode: 'fort', fortFamilies: makeFamilies([2, 1])});

    aborted.root.dispatchEvent(new Event('goonk-recruit-all'));
    aborted.batch.confirm();
    aborted.batch.update({mode: 'menu'});
    await reachLimit(limits, 2200);

    expect(aborted.root.dataset.sheet).toBe('recruit-all');

    const closedEarly = createHarness({turn: true, mode: 'fort', fortFamilies: makeFamilies([2, 1])});

    closedEarly.root.dispatchEvent(new Event('goonk-recruit-all'));
    closedEarly.batch.confirm();
    closedEarly.root.dataset.sheet = '';
    await reachLimit(limits, 2200);

    expect(closedEarly.openedSheets).toHaveLength(1);

    const noFamilies = createHarness({turn: true, mode: 'fort'});

    noFamilies.root.dispatchEvent(new Event('goonk-recruit-all'));

    expect(noFamilies.body.innerHTML).toContain('recruit-all-roster');
  });
});
