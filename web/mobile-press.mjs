import {touchGeometry,isPointerClick} from './touch-geometry.mjs';
const clickGuards=new WeakMap();
export function notifyProtectedKeyboardActivation(root,event){
 clickGuards.get(root)?.keydown(event);
 clickGuards.get(event.target)?.keydown(event);
}
// Older iOS can send a trusted MouseEvent with detail=0 after a touch.
// Keyboard-generated detail=0 clicks stay usable after their keydown.
function compatibilityClickGuard(clock){
 let until=0;
 return{start(){until=clock()+1000;},keydown(event){if(event.key==='Enter'||event.key===' ')until=0;},matches(event){return isPointerClick(event)||(event.isTrusted===true&&clock()<until);}};
}
const largestDrift = 6
function edgesOf({ left, top, width, height }) {
  return [left, top, left + width, top + height]
}
export function releasedOnSameButton(button, before, { clientX, clientY }) {
  if (!button.isConnected || button.disabled) return false
  const now = touchGeometry(button)
  if (now.revision !== before.revision) return false
  const edges = edgesOf(now)
  const start = edgesOf(before)
  if (edges.some((edge, side) => Math.abs(edge - start[side]) > largestDrift))
    return false
  const [left, top, right, bottom] = edges
  if (clientX < left || clientX > right || clientY < top || clientY > bottom)
    return false
  return button.contains(
    button.ownerDocument.elementFromPoint(clientX, clientY),
  )
}
const pressStarts = ['pointerdown', 'keydown']
const releaseEffects = ['mousedown', 'click']
function keepReleaseOn(button, clicks) {
  const doc = button.ownerDocument
  const gesture = new AbortController()
  const listen = (types, listener) => {
    for (const type of types)
      doc.addEventListener(type, listener, {
        capture: true,
        signal: gesture.signal,
      })
  }
  listen(pressStarts, () => gesture.abort())
  listen(releaseEffects, (event) => {
    if (event.type === 'click') {
      if (!clicks.matches(event)) return
      gesture.abort()
    }
    if (button.contains(event.target)) return
    event.preventDefault()
    event.stopImmediatePropagation()
  })
}
// Act on release, with a click fallback for keyboards and assistive technology.
// Suppress the compatibility click so one tap can never toggle twice.
export function bindPress(button,activate,{clock=()=>Date.now()}={}){
 button.dataset.directPress='true';
 let press=null;const clicks=compatibilityClickGuard(clock);button.addEventListener('keydown',event=>clicks.keydown(event));
 clickGuards.set(button,clicks);
 button.addEventListener('pointerdown',event=>{if(button.disabled||event.isPrimary===false||event.button>0)return;clicks.start();press={id:event.pointerId,x:event.clientX,y:event.clientY,geometry:touchGeometry(button)};try{button.setPointerCapture(event.pointerId);}catch{}});
 button.addEventListener('pointercancel',()=>{press=null;});
 button.addEventListener('pointerup',event=>{if(!press||press.id!==event.pointerId)return;const start=press;press=null;try{if(button.hasPointerCapture(event.pointerId))button.releasePointerCapture(event.pointerId);}catch{}if(Math.hypot(event.clientX-start.x,event.clientY-start.y)>12||!releasedOnSameButton(button,start.geometry,event))return;event.preventDefault();event.stopPropagation();keepReleaseOn(button,clicks);activate();});
 button.addEventListener('click',event=>{event.stopPropagation();if(button.disabled)return;if(!clicks.matches(event))activate();});
}

function keepChoiceOnPress(root, clicks) {
  let pressed = null
  const listen = (type, listener) => root.addEventListener(type, listener, true)
  const release = () => {
    const choice = pressed
    pressed = null
    return choice
  }
  listen('pointerdown', ({ target, clientX, clientY }) => {
    const label = target.closest?.('label')
    pressed = label && { label, clientX, clientY }
  })
  listen('pointercancel', release)
  listen('keydown', release)
  listen('click', (event) => {
    if (!clicks.matches(event)) return
    const choice = release()
    if (!choice || choice.label.contains(event.target)) return
    const travel = Math.hypot(
      event.clientX - choice.clientX,
      event.clientY - choice.clientY,
    )
    if (travel > 12) return
    event.preventDefault()
    event.stopImmediatePropagation()
    if (choice.label.isConnected) choice.label.control?.click()
  })
}

// Keep the original target for the entire gesture, including across an
// autosave/state update. A delayed compatibility click cannot hit a new button.
export function protectTouchClicks(root,{context=()=>'',clock=()=>Date.now()}={}){
 let held=null,activating=false,pressed=null,tapped=null;const clicks=compatibilityClickGuard(clock);
 clickGuards.set(root,clicks);
 keepChoiceOnPress(root,clicks);
 root.addEventListener('keydown',event=>clicks.keydown(event),true);
 root.addEventListener('pointerdown',event=>{
  tapped=null;pressed=event.target.closest?.('button');
  if(event.isPrimary!==false&&!(event.button>0))clicks.start();
  const button=event.target.closest?.('button');if(!button||!root.contains(button)||button.disabled||button.dataset.directPress==='true'||event.isPrimary===false||event.button>0)return;
  held={button,id:event.pointerId,x:event.clientX,y:event.clientY,context:context(),geometry:touchGeometry(button)};
  try{button.setPointerCapture(event.pointerId);}catch{}
 },true);
 root.addEventListener('pointercancel',()=>{held=null;},true);
 root.addEventListener('pointerup',event=>{
  tapped=pressed;
  if(!held||held.id!==event.pointerId)return;const press=held;held=null;event.preventDefault();event.stopPropagation();
  try{press.button.releasePointerCapture(event.pointerId);}catch{}
  const button=press.button;if(press.context!==context()||Math.hypot(event.clientX-press.x,event.clientY-press.y)>14||!releasedOnSameButton(button,press.geometry,event))return;
  keepReleaseOn(button,clicks);activating=true;try{button.click();}finally{activating=false;}
 },true);
 root.addEventListener('mousedown',event=>{if(tapped&&!tapped.contains(event.target)){event.preventDefault();event.stopPropagation();}},true);
 root.addEventListener('click',event=>{if(!activating&&event.target.closest?.('button')&&clicks.matches(event)){event.preventDefault();event.stopImmediatePropagation();}},true);
 const cancel=()=>{held=null;};window.addEventListener('blur',cancel);window.addEventListener('orientationchange',cancel);document.addEventListener('visibilitychange',cancel);return{cancel};
}
