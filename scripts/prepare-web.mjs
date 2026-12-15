import filesystem from 'node:fs';
import {copyModAssets, listModAssets} from './mod-assets.mjs';import crypto from 'node:crypto';import {execFileSync} from 'node:child_process';
import {unpackBaseGame} from './base-game.mjs';
const destination='work/vcmi-wasm/emscripten';filesystem.mkdirSync(destination,{recursive:true});
listModAssets('mod');
const archive=process.env.GOONK_ENGINE_ARCHIVE||'outputs/vcmi-wasm-goonk-0.4.231-engine.tar.gz',marker=destination+'/.archive-sha256';
const approvedArchives = new Map([
 ['outputs/vcmi-wasm-goonk-0.4.231-engine.tar.gz', '5e2d1ae337fec5d16418c910590dc3b24043f22a8ddf2b929911be34885e341f'],
 ['outputs/vcmi-wasm-heroes-starcraft-engine.tar.gz', 'c82952cf09b88ef03e3833f64026514e5abdd7c0c1d313172d1f2bca9b33edb6'],
]);
const expected = approvedArchives.get(archive);
if (!expected) throw Error('Unapproved engine archive: ' + archive);
const fingerprint=crypto.createHash('sha256').update(filesystem.readFileSync(archive)).digest('hex');
if (fingerprint !== expected) throw Error('Engine archive SHA-256 mismatch: ' + archive);
if(!filesystem.existsSync(destination+'/html5/vcmiclient.wasm')||!filesystem.existsSync(marker)||filesystem.readFileSync(marker,'utf8')!==fingerprint){execFileSync('tar',['-xzf',archive,'-C',destination]);filesystem.writeFileSync(marker,fingerprint);}
const data='work/game-data/homm3eng/home/web_user/.local/share/vcmi';
filesystem.mkdirSync(data+'/Mods',{recursive:true});filesystem.mkdirSync(data+'/Maps',{recursive:true});
if(filesystem.existsSync('game-data/manifest.json'))unpackBaseGame('game-data',data);
copyModAssets('mod', data + '/Mods');
for(const file of filesystem.readdirSync('maps').filter(f=>f.endsWith('.vmap')))filesystem.copyFileSync('maps/'+file,data+'/Maps/'+file);
