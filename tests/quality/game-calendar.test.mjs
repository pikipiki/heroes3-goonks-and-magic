import {afterEach, describe, expect, it, vi} from 'vitest';
import {localeSession} from '../../web/locale-state.mjs';
import {canViewWeeklyRecruits, createGameCalendar, gameDate} from '../../web/game-calendar.mjs';

vi.mock('../../web/ui/material-components.mjs', () => ({
  createUIElement(tagName) {
    return createMockElement(tagName);
  },
  renderMarkup(target, markup) {
    target.innerHTML = markup;
    target.labelNode = createMockElement('span');
    target.daysNode = createMockElement('strong');
  },
}));

function createMockElement(tagName) {
  const attributes = new Map();
  const children = [];
  const element = {
    tagName: tagName.toUpperCase(),
    type: '',
    className: '',
    hidden: false,
    disabled: false,
    title: '',
    textContent: '',
    innerHTML: '',
    dataset: {},
    children,
    setAttribute: (name, value) => attributes.set(name, value),
    getAttribute: (name) => attributes.get(name),
    removeAttribute: (name) => attributes.delete(name),
    toggleAttribute(name, force) {
      if (force) attributes.set(name, '');
      else attributes.delete(name);
      return Boolean(force);
    },
    append(...nodes) {
      children.push(...nodes);
    },
    querySelector(selector) {
      if (selector === '.mobile-top') return element.topBar || null;
      if (selector === '[data-recruit-label]') return element.labelNode || null;
      if (selector === '[data-recruit-days]') return element.daysNode || null;
      return null;
    },
  };
  return element;
}

const fullResources = [10, 5, 10, 5, 5, 5, 10000];

afterEach(() => {
  vi.unstubAllGlobals();
  localeSession.language = 'en';
});

describe('gameDate and canViewWeeklyRecruits', () => {
  it('computes Heroes calendar coordinates and weekly recruit visibility', () => {
    expect(gameDate(0)).toBeNull();
    expect(gameDate(-3)).toBeNull();
    expect(gameDate(1.5)).toBeNull();
    expect(gameDate(1)).toEqual({weekday: 1, week: 1, month: 1, untilNextWeek: 7});
    expect(gameDate(7)).toEqual({weekday: 7, week: 1, month: 1, untilNextWeek: 1});
    expect(gameDate(29)).toEqual({weekday: 1, week: 1, month: 2, untilNextWeek: 7});

    expect(canViewWeeklyRecruits({mode: 'map'})).toBe(true);
    expect(canViewWeeklyRecruits({mode: 'town'})).toBe(true);
    expect(canViewWeeklyRecruits({mode: 'fort'})).toBe(true);
    expect(canViewWeeklyRecruits({mode: 'hero'})).toBe(false);
    expect(canViewWeeklyRecruits({mode: 'battle'})).toBe(false);
  });
});

describe('createGameCalendar', () => {
  it('toggles visibility, formats FR/EN map/town/hero calendars, and avoids redundant writes', () => {
    vi.stubGlobal('document', {createElement: createMockElement});
    const root = createMockElement('main');
    const topBar = createMockElement('header');
    root.topBar = topBar;
    const updateCalendar = createGameCalendar(root);
    const calendar = topBar.children[0];

    updateCalendar({day: 0, mode: 'map', resources: fullResources});
    expect(calendar.hidden).toBe(true);
    expect(root.dataset.hasCalendar).toBe('false');

    updateCalendar({day: 1, mode: 'battle', resources: fullResources});
    expect(calendar.hidden).toBe(true);

    updateCalendar({day: 1, mode: 'map', resources: [1, 2]});
    expect(calendar.hidden).toBe(true);

    localeSession.language = 'fr';
    const mapDayOne = {day: 1, mode: 'map', resources: fullResources};
    updateCalendar(mapDayOne, true);
    expect(calendar.hidden).toBe(false);
    expect(calendar.disabled).toBe(false);
    expect(calendar.getAttribute('aria-expanded')).toBe('true');
    expect(calendar.getAttribute('aria-label')).toContain('Recrues dans 7 jours');
    expect(calendar.title).toContain('Jour 1 de la partie');
    expect(calendar.children[1].textContent).toBe('Jour 1 · S1 · M1');
    updateCalendar(mapDayOne, true);

    updateCalendar({day: 7, mode: 'town', townName: 'Goonkville', resources: fullResources});
    expect(calendar.dataset.hasLocation).toBe('true');
    expect(calendar.getAttribute('data-recruits-soon')).toBe('');
    expect(calendar.getAttribute('aria-label')).toContain('Goonkville.');
    expect(calendar.getAttribute('aria-label')).toContain('Recrues dans 1 jour');

    updateCalendar({day: 6, mode: 'town', resources: fullResources});
    expect(calendar.dataset.hasLocation).toBe('false');

    localeSession.language = 'en';
    updateCalendar({day: 6, mode: 'map', resources: fullResources});
    expect(calendar.children[1].textContent).toBe('Day 6 · W1 · M1');
    expect(calendar.children[2].textContent).toBe('1 day left this week');

    updateCalendar({day: 7, mode: 'hero', resources: fullResources});
    expect(calendar.disabled).toBe(true);
    expect(calendar.getAttribute('aria-haspopup')).toBeUndefined();
    expect(calendar.getAttribute('aria-label')).toBeUndefined();
    expect(calendar.title).toContain('Last day of the week');

    updateCalendar({day: 2, mode: 'fort', resources: fullResources});
    expect(calendar.title).toContain('Recruits in 6 days');
    expect(calendar.children[2].textContent).toBe('5 days left this week');
  });
});
