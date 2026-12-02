import test from 'node:test';
import assert from 'node:assert/strict';
import {fortPreviewSources} from '../web/creature-preview-source.mjs';
test('Fort cards keep their own animated source after inspecting the same creature in a separate window',()=>{
 const card={id:355,previewKey:1,preview:{w:100,h:120}},detail={id:355,previewKey:2,preview:{w:100,h:130}};
 assert.equal(fortPreviewSources([card,detail]).findLast(u=>u.id===355),card);
 assert.deepEqual(fortPreviewSources([detail]),[detail]);
 assert.deepEqual(fortPreviewSources([]),[]);
 const sources=[{id:354},card,detail];
 assert.deepEqual(fortPreviewSources(sources),[sources[0],card]);
 assert.equal(sources.length,3,'The native input list remains intact');
});
