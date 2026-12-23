import {test} from 'node:test';import assert from 'node:assert/strict';import {bindPress} from '../web/mobile-press.mjs';
function setup(){const button=new EventTarget(),page=new EventTarget();page.elementFromPoint=()=>button;Object.assign(button,{ownerDocument:page,isConnected:true,contains:node=>node===button,dataset:{},disabled:false,getBoundingClientRect:()=>({left:0,top:0,right:100,bottom:50}),setPointerCapture(){},hasPointerCapture:()=>false});let count=0,time=0;bindPress(button,()=>count++,{clock:()=>time});const send=(type,more={},target=button)=>{const e=new Event(type,{cancelable:true});Object.assign(e,{pointerId:1,isPrimary:true,button:0,clientX:40,clientY:25,detail:1,...more});target.dispatchEvent(e);return e.defaultPrevented;};return{send,page,get count(){return count;},set time(v){time=v;}};}
test('A held touch activates once, not twice when its compatibility click follows',()=>{const b=setup();b.send('pointerdown');b.time=250;b.send('pointerup');assert.equal(b.count,1);b.time=550;b.send('click');assert.equal(b.count,1);b.send('click',{detail:0});assert.equal(b.count,2);});
test('Drags and canceled touches do not turn into a view toggle',()=>{const b=setup();b.send('pointerdown');b.send('pointerup',{clientX:65});b.send('click');assert.equal(b.count,0);b.send('pointerdown');b.send('pointercancel');b.send('click');assert.equal(b.count,0);});

test('A delayed touch click without a completed pointer pair never activates a control',()=>{const b=setup();b.send('pointerdown');b.send('pointercancel');b.time=2500;b.send('click',{detail:0,pointerType:'touch'});assert.equal(b.count,0);b.send('click',{detail:0});assert.equal(b.count,1);});

test('iOS detail-zero touch compatibility clicks are suppressed while keyboard activation remains usable',()=>{
 const listeners=new Map(),page=new EventTarget(),button={ownerDocument:page,isConnected:true,contains:node=>node===button,dataset:{},disabled:false,addEventListener(type,listener){listeners.set(type,listener);},getBoundingClientRect:()=>({left:0,top:0,right:100,bottom:50}),setPointerCapture(){},hasPointerCapture:()=>false};
 page.elementFromPoint=()=>button;let time=0,count=0;bindPress(button,()=>count++,{clock:()=>time});
 const send=(type,patch={})=>listeners.get(type)?.({pointerId:1,isPrimary:true,button:0,clientX:40,clientY:25,isTrusted:true,detail:0,preventDefault(){},stopPropagation(){},...patch});
 send('pointerdown');time=250;send('pointerup');assert.equal(count,1);
 time=550;send('click');assert.equal(count,1,'Delayed iOS touch click must not activate a second control');
 send('keydown',{key:'Enter'});send('click');assert.equal(count,2);
 time=600;send('pointerdown');send('pointercancel');time=800;send('click');assert.equal(count,2,'Canceled touch does not become a keyboard click');
 time=1800;send('click');assert.equal(count,3,'Independent assistive activation remains usable');
});

test('The end of a tap never reaches the panel it opened', () => {
  const press = setup()
  const reach = (type, more) => press.send(type, more, press.page)
  press.send('pointerdown')
  press.send('pointerup')
  assert.equal(press.count, 1)
  assert.equal(reach('mousedown'), true)
  assert.equal(reach('click'), true)
  assert.equal(reach('click'), false, 'Only the click of the same tap stops')
})

test('A new press or a key ends the previous tap', () => {
  for (const start of ['pointerdown', 'keydown']) {
    const press = setup()
    press.send('pointerdown')
    press.send('pointerup')
    press.send(start, {}, press.page)
    assert.equal(press.send('mousedown', {}, press.page), false)
    assert.equal(press.send('click', {}, press.page), false)
  }
})
