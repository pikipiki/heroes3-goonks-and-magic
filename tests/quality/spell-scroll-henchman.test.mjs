import {it, expect, vi, afterEach} from 'vitest';
import {createSpellScroll} from '../../web/spell-scroll.mjs';
import {renderHenchmanSheet} from '../../web/henchman-sheet.mjs';
import {localeSession} from '../../web/locale-state.mjs';

const defaultLanguage = localeSession.language;

afterEach(() => {
  localeSession.language = defaultLanguage;
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('collects paginated adventure spells and resolves native pages on cast', async () => {
  const commands = [];
  const scroll = createSpellScroll((code, delta) => commands.push([code, delta]));
  const firstPage = scroll.accept(
    {school: 1, combatSpells: false, inCombat: false, scrollable: false, pages: 3, page: 0, spells: [{id: 10}]},
    'hero-1',
  );

  expect(firstPage.spells).toEqual([{id: 10, nativePage: 0}]);

  await Promise.resolve();

  expect(commands).toEqual([[50, 1]]);

  scroll.accept(
    {school: 1, combatSpells: false, inCombat: false, scrollable: false, pages: 3, page: 0, spells: [{id: 10}]},
    'hero-1',
  );
  await Promise.resolve();

  expect(commands).toEqual([[50, 1]]);

  const secondPage = scroll.accept(
    {school: 1, combatSpells: false, inCombat: false, scrollable: false, pages: 3, page: 1, spells: [{id: 10}, {id: 20}]},
    'hero-1',
  );

  expect(secondPage.spells.map((entry) => entry.id)).toEqual([10, 20]);

  await Promise.resolve();

  expect(commands).toEqual([[50, 1], [50, 1]]);

  const onCast = vi.fn();

  scroll.accept(
    {school: 1, combatSpells: false, inCombat: false, scrollable: false, pages: 3, page: 2},
    'hero-1',
  );
  scroll.choose({id: 10, nativePage: 0}, onCast);

  expect(commands.at(-1)).toEqual([50, -1]);

  scroll.accept(
    {school: 1, combatSpells: false, inCombat: false, scrollable: false, pages: 3, page: 1},
    'hero-1',
  );
  await Promise.resolve();

  expect(commands.at(-1)).toEqual([50, -1]);

  scroll.accept(
    {school: 1, combatSpells: false, inCombat: false, scrollable: false, pages: 3, page: 0},
    'hero-1',
  );
  await Promise.resolve();

  expect(onCast).toHaveBeenCalledTimes(1);

  scroll.accept({school: 2, combatSpells: true, inCombat: true, pages: 1}, 'hero-1');

  const directCast = vi.fn();

  scroll.choose({id: 30, nativePage: 0}, directCast);

  expect(directCast).toHaveBeenCalledTimes(1);

  const sameMoveScroll = createSpellScroll((code, delta) => commands.push([code, delta]));

  sameMoveScroll.accept({school: 1, combatSpells: false, inCombat: false, pages: 2}, 'hero-2');
  sameMoveScroll.choose({id: 1, nativePage: 1}, () => {});
  sameMoveScroll.accept({school: 1, combatSpells: false, inCombat: false, pages: 2}, 'hero-2');
});

it('omits a missing companion section and describes an empty English slot', () => {
  expect(renderHenchmanSheet({})).toBe('');

  localeSession.language = 'en';

  expect(renderHenchmanSheet({henchman: {}})).toContain('No companion selected.');
});

it('renders henchman sheet states in FR and EN with escaping and banner controls', () => {
  localeSession.language = 'fr';

  const emptyMarkup = renderHenchmanSheet({
    henchman: {
      unit: null,
      returnToArmy: false,
      replacementLossPercent: 25,
      candidates: [{slot: 0, id: 5, name: 'A&B', available: true}],
    },
  });

  expect(emptyMarkup).toContain('Aucun compagnon choisi.');
  expect(emptyMarkup).toContain('A&amp;B');
  expect(emptyMarkup).toContain('25 %');

  const fullFr = renderHenchmanSheet(
    {
      picked: true,
      henchman: {
        unit: {id: 2, name: '<Imp>', attack: 4, defense: 3, damageMin: 1, damageMax: 2, health: 4, speed: 5},
        level: 3,
        alive: false,
        experience: 120,
        nextLevel: 80,
        stackExperienceEnabled: true,
        stackExperience: 500,
        rank: 2,
        canResurrect: true,
        resurrectionCost: 300,
        reviveAnywhere: true,
        bannerEnabled: true,
        bannerStyle: 1,
        canEquipHeldBanner: true,
        canReturnBanner: true,
        returnToArmy: true,
        candidates: [{slot: 1, id: 8, name: null, available: false}],
      },
    },
    {portrait: (unit) => `<i data-id="${unit.id}"></i>`, canAct: true},
  );

  expect(fullFr).toContain('&lt;Imp&gt;');
  expect(fullFr).toContain('Ressusciter · 300 or');
  expect(fullFr).toContain('Donner la bannière portée');
  expect(fullFr).toContain('Attaque');

  localeSession.language = 'en';

  const fullEn = renderHenchmanSheet(
    {
      henchman: {
        unit: {id: 3, name: 'Elf', attack: 9, defense: 5, damageMin: 3, damageMax: 5, health: 15, speed: 6},
        level: 1,
        alive: true,
        experience: 0,
        nextLevel: 100,
        bannerEnabled: true,
        bannerStyle: -1,
        canEquipBanner: true,
      },
    },
    {canAct: true},
  );

  expect(fullEn).toContain('Alive');
  expect(fullEn).toContain('Equip banner');
  expect(fullEn).toContain('Replacing a living henchman returns it to your army.');

  const deadTownEn = renderHenchmanSheet({
    henchman: {
      unit: {id: 4, name: 'Orc', attack: 8, defense: 4, damageMin: 2, damageMax: 5, health: 15, speed: 4},
      level: 2,
      alive: false,
      experience: 50,
      nextLevel: 50,
      reviveAnywhere: false,
      bannerEnabled: true,
      bannerStyle: 99,
      replacementLossPercent: 10,
      returnToArmy: false,
    },
  });

  expect(deadTownEn).toContain('Resurrection requires visiting one of your towns.');
  expect(deadTownEn).toContain('previous henchman leaves the hero.');
});

it('enables valid actions for an available French companion and locks them during a request', () => {
  localeSession.language = 'fr';

  const state = {
    unit: {id: 4, name: "L’elfe \"rouge\" et l'orc"},
    alive: true,
    bannerEnabled: true,
    bannerStyle: 0,
    canReturnBanner: true,
    candidates: [
      {slot: 0, id: 8, name: 'Sonic', available: true},
      {slot: 1, id: 9, name: 'Bubu', available: false},
    ],
  };
  const markup = renderHenchmanSheet({henchman: state}, {canAct: true});

  expect(markup).toContain('En vie');
  expect(markup).toContain('&quot;rouge&quot; et l&#39;orc');
  expect(markup).toContain('Style équipé : Vitalité');
  expect(markup).toMatch(/data-henchman-action="5"\s*>Remettre dans le sac/);
  expect(markup).toMatch(/data-henchman-slot="1" aria-pressed="false"\s*>Attaque/);
  expect(markup).toMatch(/data-henchman-creature="8"\s*>/);
  expect(markup).toMatch(/data-henchman-creature="9" disabled>/);
  expect(renderHenchmanSheet({henchman: state}, {canAct: true, pending: true}))
    .toMatch(/data-henchman-action="5" disabled>/);

  const noReturn = renderHenchmanSheet({henchman: {...state, canReturnBanner: false}}, {canAct: true});

  expect(noReturn).toMatch(/data-henchman-action="5" disabled>/);
});

it('localizes resurrection, experience and banner restrictions according to the current language', () => {
  const state = {
    unit: {id: 3, name: 'Elf'},
    alive: false,
    canResurrect: true,
    resurrectionCost: 200,
    stackExperienceEnabled: true,
    bannerEnabled: true,
    bannerStyle: -1,
    canEquipHeldBanner: true,
    canEquipBanner: false,
  };

  localeSession.language = 'fr';

  const french = renderHenchmanSheet({henchman: state}, {canAct: true});

  expect(french).toContain('La résurrection se fait dans une ville');
  expect(french).toMatch(/data-henchman-action="2"\s*>Ressusciter/);
  expect(french).toMatch(/data-henchman-action="3" disabled>Équiper la bannière/);

  localeSession.language = 'en';

  const english = renderHenchmanSheet(
    {picked: true, henchman: {...state, reviveAnywhere: true, bannerStyle: 0}},
    {canAct: true, pending: true},
  );

  expect(english).toContain('Stack experience');
  expect(english).toContain('Dismissing the henchman loses its banner');
  expect(english).toContain('You can resurrect your henchman here');
  expect(english).toMatch(/data-henchman-action="6" disabled>Give held banner/);

  const cannotResurrect = renderHenchmanSheet({henchman: {...state, canResurrect: false}}, {canAct: true});

  expect(cannotResurrect).toMatch(/data-henchman-action="2" disabled>Resurrect/);
});
