// Reuse the bundled English tables and native French catalogue for live
// language changes. This reads game data; it never changes the engine archive.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {readEraArchive,readCreatureTable} from './era-bridge/resources.mjs';
import {readQuotedTsv} from './era-bridge/objects/spell-catalog.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const JSON5=createRequire(new URL('../work/browser-tests/package.json',import.meta.url))('json5');
const read=file=>JSON5.parse(fs.readFileSync(path.join(root,file),'utf8'));
const dictionary=read('web/i18n-dictionary.json'),aliases=read('web/i18n-aliases.json');
const french=read('mod/goonk/Content/translation/h3-french.json');
const archive=readEraArchive(fs.readFileSync(path.join(root,'work/game-data/homm3eng/home/web_user/.local/share/vcmi/Data/H3bitmap.lod')));
const table=name=>readQuotedTsv(archive.extract(name).toString('latin1'));
const add=(en,id)=>{
 const fr=french[id];if(!en||!fr||en===fr)return;
 dictionary[fr]??=en;aliases[en]??=fr;
};
const creatures=readCreatureTable(archive.extract('CRTRAITS.TXT').toString('latin1'));
for(const file of fs.readdirSync(path.join(root,'work/vcmi-wasm/config/creatures'))){
 if(!file.endsWith('.json'))continue;
 for(const [key,creature]of Object.entries(read('work/vcmi-wasm/config/creatures/'+file))){
  const row=creatures[creature.index];if(!row)continue;
  for(const kind of['singular','plural'])add(row.name[kind],`creatures.core.${key}.name.${kind}`);
 }
}
const classes=table('HCTRAITS.TXT').filter(row=>row[0]&&/^\d+\.\d+$/.test(row[1]));
for(const [key,heroClass]of Object.entries(read('work/vcmi-wasm/config/heroClasses.json')))add(classes[heroClass.index]?.[0],`heroClass.core.${key}.name`);
const artifacts=table('ARTRAITS.TXT').filter(row=>row[0]&&/^\d+$/.test(row[1]));
for(const [key,artifact]of Object.entries(read('work/vcmi-wasm/config/artifacts.json')))add(artifacts[artifact.index]?.[0],`artifact.core.${key}.name`);
const spells=table('SPTRAITS.TXT').filter(row=>row.length>=34&&/^\d+$/.test(row[2]));
for(const file of fs.readdirSync(path.join(root,'work/vcmi-wasm/config/spells'))){
 if(!file.endsWith('.json'))continue;
 for(const [key,spell]of Object.entries(read('work/vcmi-wasm/config/spells/'+file)))add(spells[spell.index]?.[0],`spell.core.${key}.name`);
}
for(const [file,data]of[['web/i18n-dictionary.json',dictionary],['web/i18n-aliases.json',aliases]])fs.writeFileSync(path.join(root,file),JSON.stringify(data,null,2)+'\n');
console.log('Native English/French labels imported from bundled tables.');
