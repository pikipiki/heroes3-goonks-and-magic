import {afterEach, describe, expect, it, vi} from 'vitest';
import {heroManaText, heroMovementSummary, movementBand, watchHeroMovement} from '../../web/hero-movement.mjs';

const menuMocks = vi.hoisted(() => ({
  createPopupMenu: vi.fn(),
}));

vi.mock('../../web/ui/menu.mjs', () => ({
  createPopupMenu: menuMocks.createPopupMenu,
}));

afterEach(() => {
  vi.unstubAllGlobals();
  menuMocks.createPopupMenu.mockReset();
});

describe('heroManaText and movementBand', () => {
  it('formats mana text in EN and FR and classifies movement bands', () => {
    expect(heroManaText(undefined, 20)).toBe('');
    expect(heroManaText(-5, undefined)).toBe('Mana 0');
    expect(heroManaText(12.9, 30.2, 'fr')).toBe('Magie 12/30');
    expect(heroManaText(8, -2, 'en')).toBe('Mana 8/0');

    expect(movementBand({movement: 0})).toBe('empty');
    expect(movementBand({movement: 'bad'})).toBe('empty');
    expect(movementBand({movement: 1000})).toBe('high');
    expect(movementBand({movement: 500})).toBe('medium');
    expect(movementBand({movement: 200})).toBe('low');
    expect(movementBand({movement: 600, movementLimit: 1000})).toBe('high');
    expect(movementBand({movement: 250, movementLimit: 1000})).toBe('medium');
    expect(movementBand({movement: 100, movementLimit: 1000})).toBe('low');
  });
});

describe('heroMovementSummary', () => {
  it('renders empty, fallback solo, full multi-hero, and compact summaries in EN and FR', () => {
    expect(heroMovementSummary({})).toBe('');

    const soloFallback = heroMovementSummary({
      heroName: 'Sandro <Necro>',
      movement: 0,
      heroMana: 10,
      heroManaLimit: 20,
      heroHasSpellbook: false,
      turn: true,
    }, 'fr');
    expect(soloFallback).toContain('data-hero-solo="true"');
    expect(soloFallback).toContain('Sandro &lt;Necro&gt;');
    expect(soloFallback).toContain('is-active is-exhausted');
    expect(soloFallback).toContain('Sans grimoire');
    expect(soloFallback).toContain('disabled');

    const fullMulti = heroMovementSummary({
      turn: true,
      heroId: 2,
      heroes: [
        {id: 1, index: 4, name: null, movement: undefined, mana: undefined, hasSpellbook: true},
        {id: 2, name: 'Crag & "Hack"', movement: 1200, mana: undefined, hasSpellbook: false},
        {id: 3, name: 'Solmyr', movement: 500, mana: 40, manaLimit: 80, hasSpellbook: true},
      ],
    }, 'en');
    expect(fullMulti).toContain('data-hero-solo="false"');
    expect(fullMulti).toContain('data-hero-index="4"');
    expect(fullMulti).toContain('— MP');
    expect(fullMulti).toContain('Crag &amp; &quot;Hack&quot;');
    expect(fullMulti).toContain('No spellbook');
    expect(fullMulti).toContain('Mana 40/80');

    const compactSolo = heroMovementSummary({
      turn: false,
      heroName: 'Yog',
      movement: undefined,
      heroMana: 5,
      heroHasSpellbook: false,
    }, 'fr', {compact: true});
    expect(compactSolo).toContain('hero-movement-compact');
    expect(compactSolo).toContain('tabindex="-1"');
    expect(compactSolo).toContain('— M');
    expect(compactSolo).toContain('Sans grimoire');

    const compactFrenchFinite = heroMovementSummary({
      turn: true,
      heroName: 'Yog',
      movement: 1500,
      heroMana: 5,
    }, 'fr', {compact: true});
    expect(compactFrenchFinite).toContain('1 500 M');

    const compactMulti = heroMovementSummary({
      turn: true,
      heroId: 9,
      heroes: [
        {id: 8, index: 2, name: 'Orrin', movement: 850, mana: 10, hasSpellbook: true},
        {id: 9, name: 'Valeska', movement: 300, mana: 0, hasSpellbook: false},
      ],
    }, 'en', {compact: true});
    expect(compactMulti).toContain('hero-picker-chevron');
    expect(compactMulti).toContain('data-hero-index="2"');
    expect(compactMulti).toContain('aria-pressed="true"');
    expect(compactMulti).toContain('No spellbook');
  });
});

describe('watchHeroMovement', () => {
  it('syncs popup menu lifecycle and horizontal scroll buttons on scroll and resize', () => {
    const observed = [];
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback) {
        this.callback = callback;
      }
      observe(node) {
        observed.push(node);
      }
    });

    const disposers = [];
    const appendedLists = [];
    menuMocks.createPopupMenu.mockImplementation(() => {
      const dispose = vi.fn();
      const append = vi.fn();
      disposers.push(dispose);
      appendedLists.push(append);
      return {dispose, list: {append}};
    });

    const leftButton = {dataset: {heroScroll: '-1'}, hidden: false, disabled: false};
    const rightButton = {dataset: {heroScroll: '1'}, hidden: false, disabled: false};
    let currentPicker = null;
    let currentList = null;
    const listeners = [];
    const nav = {
      addEventListener: (eventName, handler, capture) => listeners.push({eventName, handler, capture}),
      querySelector(selector) {
        if (selector === '.hero-picker') return currentPicker;
        if (selector === '.hero-movement-list') return currentList;
        return null;
      },
      querySelectorAll(selector) {
        return selector === '[data-hero-scroll]' ? [leftButton, rightButton] : [];
      },
    };

    const paint = watchHeroMovement(nav);
    expect(observed).toEqual([nav]);
    expect(listeners[0]).toMatchObject({eventName: 'scroll', capture: true});

    paint();
    expect(menuMocks.createPopupMenu).not.toHaveBeenCalled();

    const firstSummary = {querySelectorAll: () => ['opt-1', 'opt-2']};
    currentPicker = {closest: () => firstSummary};
    paint();
    expect(menuMocks.createPopupMenu).toHaveBeenCalledTimes(1);
    expect(appendedLists[0]).toHaveBeenCalledWith('opt-1', 'opt-2');

    paint();
    expect(menuMocks.createPopupMenu).toHaveBeenCalledTimes(1);
    expect(appendedLists[0]).toHaveBeenCalledTimes(2);

    const secondSummary = {querySelectorAll: () => ['opt-3']};
    currentPicker = {closest: () => secondSummary};
    paint();
    expect(disposers[0]).toHaveBeenCalledOnce();
    expect(menuMocks.createPopupMenu).toHaveBeenCalledTimes(2);

    currentPicker = null;
    currentList = {scrollWidth: 100, clientWidth: 100, scrollLeft: 0};
    paint();
    expect(disposers[1]).toHaveBeenCalledOnce();
    expect(leftButton.hidden).toBe(true);
    expect(rightButton.hidden).toBe(true);

    currentList = {scrollWidth: 300, clientWidth: 100, scrollLeft: 0};
    paint();
    expect(leftButton).toMatchObject({hidden: false, disabled: true});
    expect(rightButton).toMatchObject({hidden: false, disabled: false});

    currentList.scrollLeft = 200;
    paint();
    expect(leftButton).toMatchObject({hidden: false, disabled: false});
    expect(rightButton).toMatchObject({hidden: false, disabled: true});
  });
});
