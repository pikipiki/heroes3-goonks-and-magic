import {expect, test} from 'vitest';
import {additionalHiddenDeclarations} from './dom-visibility.mjs';

const filename = 'web/controls.css';

test('preserves a historical rule when other declarations change', () => {
  const before = '@layer controls { .panel { display: none; } }';
  const after = '@layer controls { .panel { display: none; color: red; } .other { display: grid; } }';
  expect(additionalHiddenDeclarations(before, after, filename)).toEqual([]);
});

test('reports new hidden declarations across responsive conditions', () => {
  const previous = '.hero-slot { display: none; }';
  const current = `@media (orientation: portrait) {
    .hero-slot { display: NONE; }
    .hero-art { visibility: hidden; }
    .hero-controls { content-visibility: hidden; }
  }`;
  const findings = additionalHiddenDeclarations(previous, current, filename);
  expect(findings.map(({property}) => property)).toEqual([
    'display: none', 'visibility: hidden', 'content-visibility: hidden',
  ]);
  expect(findings[0]).toMatchObject({
    scope: '@media (orientation: portrait) › .hero-slot',
    line: 2,
  });
});

test('rejects adding a second copy of an existing hide rule', () => {
  const before = '.hero-slot { display: none; }';
  expect(additionalHiddenDeclarations(before, before + before, filename)).toHaveLength(1);
});

test('allows redundant hiding to be removed at the source', () => {
  expect(additionalHiddenDeclarations('.hero-slot { display: none; }', '', filename)).toEqual([]);
});
