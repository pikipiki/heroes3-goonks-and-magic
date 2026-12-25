import {test} from 'node:test';import assert from 'node:assert/strict';
import {cheatCodes,cheatObstacle} from '../web/cheat-codes.mjs';
test('Cheats respect game options, turns and selected targets',()=>{
 const ready={cheatReady:true,cheatsAllowed:true};
 const hero=cheatCodes.find(x=>x.target==='hero'),town=cheatCodes.find(x=>x.target==='town'),player=cheatCodes.find(x=>x.target==='player');
 assert.equal(cheatObstacle(player,ready),null);
 assert.equal(cheatObstacle(player,{...ready,cheatsAllowed:false}),'disabled');
 assert.equal(cheatObstacle(player,{...ready,cheatReady:false}),'notReady');
 assert.equal(cheatObstacle(hero,ready),'needsHero');
 assert.equal(cheatObstacle(hero,{...ready,heroName:'Gardien'}),null);
 assert.equal(cheatObstacle(town,ready),'needsTown');
 assert.equal(cheatObstacle(town,{...ready,townName:'Goonkbourg'}),null);
});
