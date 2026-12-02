import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import portraits from '../web/goonk-hero-portraits-data.mjs';
import artwork from '../web/goonk-hd-portraits-data.mjs';

test('Every Goonk hero resolves to its HD artwork in English and French', () => {
 const read = file => JSON.parse(fs.readFileSync(new URL('../mod/goonk/' + file, import.meta.url)));
 const mod = read('mod.json'), heroes = {};
 for (const file of mod.heroes) for (const [id, hero] of Object.entries(read('Content/' + file))) {
  heroes[id] = {...heroes[id], ...hero, texts: {...heroes[id]?.texts, ...hero.texts}};
 }
 const french = Object.assign({}, ...mod.french.translations.map(file => read('Content/' + file)));
 const art = {pink:'paingpaing',lancer:'picpique',archer:'zinzeclair',fart:'bubu',vomit:'glouglou',blue:'bobope',fire:'maillemaille'};
 const expected = {};
 for (const [id, hero] of Object.entries(heroes)) {
  const creature = art[hero.images.large.match(/\/([^/]+)-large\.png$/)[1]];
  const region = artwork[creature];
  assert(region.w > 300 && region.h > 300, id + ' uses original detailed artwork');
  for (const name of [hero.texts.name, french[`hero.goonk.${id}.name`]]) {
   assert(name, id + ' has both localized names');
   expected[name] = 'goonk:' + creature;
  }
 }
 assert.deepEqual(portraits, expected);
 assert.equal(Object.keys(heroes).length, 9);
 assert.equal(portraits.Melodia, undefined, 'Other factions keep native portraits');
});
