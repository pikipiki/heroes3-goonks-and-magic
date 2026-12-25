// Browser rotation/toolbar events often describe the same final geometry.
// Ignore duplicates so a fresh touch isn't cancelled by a late resize event.
export function coalesceViewportResize(read,apply,{schedule=fn=>requestAnimationFrame(fn)}={}){
 let pending=false,last='';
 return()=>{if(pending)return;pending=true;schedule(()=>{pending=false;const size=read(),key=JSON.stringify(size);if(key===last)return;last=key;apply(size);});};
}
// Keep dragging in logical map pixels while avoiding a native command per
// touch sample. Keep subpixel remainders: zoomed, slow drags may move less
// than one native pixel per frame. A rotation cancels old-viewport samples.
export function createMapPan(send,{schedule=fn=>requestAnimationFrame(fn)}={}){
 let x=0,y=0,pending=false,generation=0;
 return{
  add(dx,dy){x+=dx;y+=dy;if(pending)return;pending=true;const token=generation;schedule(()=>{if(token!==generation)return;pending=false;const delta={x:Math.round(x)||0,y:Math.round(y)||0};x-=delta.x;y-=delta.y;if(delta.x||delta.y)send(delta);});},
  cancel(){generation++;pending=false;x=0;y=0;}
 };
}

export function isLandscapeOrientation(win=typeof window!=='undefined'?window:null,lw=0,lh=0){
 // Physical orientation settles before Safari's layout/media queries after wake.
 if(typeof win?.orientation==='number')return Math.abs(win.orientation)===90;
 const physicalScreen=!win?.navigator||win.navigator.userAgentData?.mobile||/Android|iPhone|iPad|iPod/.test(win.navigator.userAgent||'');
 if(physicalScreen&&win?.screen?.orientation?.type)return win.screen.orientation.type.startsWith('landscape');
 if(win?.matchMedia?.('(orientation: landscape)')?.matches)return true;
 if(win?.matchMedia?.('(orientation: portrait)')?.matches)return false;
 if(lw>0&&lh>0)return lw>lh;
 const winW=win?.innerWidth||0;
 const winH=win?.innerHeight||0;
 if(winW>0&&winH>0)return winW>winH;
 if(win?.screen?.orientation?.type)return win.screen.orientation.type.startsWith('landscape');
 return false;
}

const writeData=(node,name,value)=>{if(node.dataset[name]!==value)node.dataset[name]=value;};

export function editingViewport(browser){
 const active=browser.document?.activeElement;
 return active?.tagName==='TEXTAREA'||(active?.tagName==='INPUT'&&/^(text|search|email|url|tel|password|number)$/.test(active.type||'text'));
}

function isStaleCssViewport(dynamic,dynamicChanged,isLandscape,layout,visible){
 return !dynamicChanged&&dynamic?.width>0&&dynamic.height>0&&
  (dynamic.width>dynamic.height)!==isLandscape&&
  (layout.width>layout.height)===isLandscape&&(visible.width>visible.height)===isLandscape;
}

// iOS Home Screen rotation can leave a scrolled layout viewport while painting
// fixed controls at their old visual position. Anchor the app in document space
// at the current scroll origin instead: client rects and finger coordinates then
// share the same origin. This also follows browser toolbar/keyboard resizing.
export function anchorMobileViewport(root,win=window){
 const viewport=win.visualViewport;let pending=false,disposed=false,lastLayoutWidth,lastDynamicWidth,rotationPending=true,lastUneditedSize=null;
 const wakeTimers=new Set(),physicalViewports=new Map();
 const probe=win.document?.createElement?.('div');if(probe){probe.setAttribute('aria-hidden','true');Object.assign(probe.style,{position:'fixed',width:'100dvw',height:'100dvh',visibility:'hidden',pointerEvents:'none',inset:'0'});win.document.body.append(probe);}
 function clearWakeTimers(){for(const t of wakeTimers)clearTimeout(t);wakeTimers.clear();}
 function update(){
  if(disposed||(win.document?.hidden===true))return;
  const layout=win.document?.documentElement;
  const layoutWidth=layout?.clientWidth||win.innerWidth;
  const layoutHeight=layout?.clientHeight||win.innerHeight;
  const scale=viewport?.scale??1;
  const dynamic=probe?.getBoundingClientRect();
  const dynamicChanged=dynamic?.width>0&&lastDynamicWidth!==undefined&&Math.abs(dynamic.width-lastDynamicWidth)>2;
  const zoomed=scale>1.01&&!dynamicChanged&&!rotationPending;
  // A rotation can change the layout before Chromium reports the new
  // visual viewport. Use the new layout instead of retaining the old size.
  if(zoomed&&layoutWidth===lastLayoutWidth)return;
  const width=zoomed?layoutWidth:(viewport?.width??layoutWidth);
  const height=zoomed?layoutHeight:(viewport?.height??layoutHeight);
  if(!(width>0&&height>0))return;
  const lw=layoutWidth||width;
  const lh=layoutHeight||height;
  const editing=editingViewport(win);
  let isLandscape=isLandscapeOrientation(win,lw,lh);
  const isPortrait=!isLandscape;
  let finalWidth=width,finalHeight=height;
  // A correctly oriented visual viewport is the visible area (Safari toolbars
  // can make it shorter than innerHeight). Only repair inverted stale sizes.
  if((isLandscape&&width<=height)||(isPortrait&&width>=height)){
   const candidates=[[lw,lh],[win.innerWidth,win.innerHeight]];
   const aligned=candidates.find(([w,h])=>w>0&&h>0&&(isLandscape?w>=h:h>=w));
   [finalWidth,finalHeight]=aligned??[height,width];
  }
  // Safari can retain a height from before rotation even when both sizes have
  // the same orientation. Bound it by an independently aligned layout size.
  if(!zoomed)for(const [w,h] of [[win.innerWidth,win.innerHeight]])
   if(w>0&&h>0&&Math.abs(w-finalWidth)<2&&(isLandscape?w>=h:h>=w))finalHeight=Math.min(finalHeight,h);
  // Chrome iOS may keep orientation, clientWidth and even innerWidth from
  // portrait while CSS viewport units already describe the painted landscape.
  // Also treat its post-rotation scale below 1 as browser auto-scaling, not pinch.
  const staleDynamic=isStaleCssViewport(dynamic,dynamicChanged,isLandscape,{width:lw,height:lh},Math.abs(width-height)>2?{width,height}:{width:finalWidth,height:finalHeight});
  const cssViewport=dynamic?.width>0&&dynamic.height>0&&!zoomed&&!editing&&!staleDynamic;
  const autoScaled=scale<.99&&viewport?.width>0&&viewport.height>0;
  if(cssViewport){
   finalWidth=dynamic.width;finalHeight=dynamic.height;
   if(viewport?.width>0&&Math.abs(viewport.width-finalWidth)<2&&scale>=.99&&scale<=1.01)finalHeight=Math.min(finalHeight,viewport.height);
   isLandscape=finalWidth>finalHeight;
  }
  if(autoScaled){
   if((viewport.width>viewport.height)!==(layoutWidth>layoutHeight)){finalWidth=viewport.width;finalHeight=viewport.height;}
   else if(!cssViewport){finalWidth=layoutWidth;finalHeight=Math.min(layoutHeight,viewport.height*scale);}
   isLandscape=finalWidth>finalHeight;
  }
  // Android Chrome can wake with all viewport APIs retaining a portrait height,
  // even though their width and physical screen orientation are landscape.
  // Keep the last measured usable area for that screen, including browser bars.
  const physicalMobile=/Android/.test(win.navigator?.userAgent||'');
  const sw=win.screen?.width,sh=win.screen?.height;
  if(physicalMobile&&!zoomed&&sw>0&&sh>0){
   const screenW=isLandscape?Math.max(sw,sh):Math.min(sw,sh);
   const screenH=isLandscape?Math.min(sw,sh):Math.max(sw,sh);
   const key=screenW+':'+screenH;
   if(finalWidth<=screenW+2&&finalHeight<=screenH+2){
    if(!editing)physicalViewports.set(key,{width:finalWidth,height:finalHeight});
   }else{
    const previous=physicalViewports.get(key);
    if(previous){finalWidth=previous.width;finalHeight=previous.height;}
    else{finalWidth=Math.min(finalWidth,screenW);finalHeight=Math.min(finalHeight,screenH);}
    isLandscape=finalWidth>finalHeight;
   }
  }
  if(dynamic?.width>0)lastDynamicWidth=dynamic.width;
  lastLayoutWidth=layoutWidth;rotationPending=false;
  if(root.dataset){
   writeData(root,'orientation',isLandscape?'landscape':'portrait');
   const angle=typeof win.orientation==='number'?win.orientation:(win.screen?.orientation?.angle??0);
   writeData(root,'notchSide',!isLandscape?'top':(angle===-90||angle===270||win.screen?.orientation?.type==='landscape-secondary')?'right':'left');
  }
  // pageTop/pageLeft may lag scrollTo(0,0) after an iOS wake. Gameplay has no
  // keyboard panning; anchor its document-space box to the actual scroll origin.
  if(!editing){lastUneditedSize={width:finalWidth,height:finalHeight};}
  else if(lastUneditedSize&&isLandscape===(lastUneditedSize.width>lastUneditedSize.height)){
   finalWidth=lastUneditedSize.width;
   finalHeight=Math.max(finalHeight,lastUneditedSize.height);
  }
  const left=editing&&Number.isFinite(viewport?.pageLeft)?viewport.pageLeft:win.scrollX||0;
  const visualOffset=Math.max(0,viewport?.offsetTop||0);
  let top=editing&&Number.isFinite(viewport?.pageTop)?viewport.pageTop:(win.scrollY||0)+(Math.abs((viewport?.pageTop||0)-(win.scrollY||0)-visualOffset)<2?visualOffset:0);
  if(editing&&viewport?.height>0&&viewport.height<finalHeight-40){
   const activeRect=win.document?.activeElement?.getBoundingClientRect?.();
   const visibleBottom=viewport.height-8;
   if(activeRect&&activeRect.bottom>visibleBottom){
    top-=Math.max(0,Math.min(Math.max(0,activeRect.top-8),activeRect.bottom-visibleBottom));
   }
  }
  const next={position:'absolute',right:'auto',bottom:'auto',left:left+'px',top:top+'px',width:finalWidth+'px',height:finalHeight+'px'};
  for(const [name,value] of Object.entries(next))if(root.style[name]!==value)root.style[name]=value;
 }
 function schedule(){if(disposed||pending)return;pending=true;win.requestAnimationFrame(()=>{pending=false;update();});}
 function onWake(){
  if(win.document?.hidden===true)return;
  clearWakeTimers();
  lastLayoutWidth=undefined;rotationPending=true;
  if(typeof win.scrollTo==='function')try{win.scrollTo(0,0);}catch(_){}
  schedule();
  for(const delay of [60,150,300,500,800,1500,2500]){
   const timer=setTimeout(()=>{
    wakeTimers.delete(timer);
    if(disposed||win.document?.hidden===true)return;
    if(typeof win.scrollTo==='function')try{win.scrollTo(0,0);}catch(_){}
    schedule();
   },delay);
   wakeTimers.add(timer);
  }
 }
 function onOrientationChange(){
  clearWakeTimers();
  lastLayoutWidth=undefined;rotationPending=true;
  if(typeof win.scrollTo==='function')try{win.scrollTo(0,0);}catch(_){}
  update();schedule();
  for(const delay of [50,120,250,450,750,1500,2500]){
   const timer=setTimeout(()=>{
    wakeTimers.delete(timer);
    if(disposed||win.document?.hidden===true)return;
    if(!editingViewport(win)&&typeof win.scrollTo==='function'&&(win.scrollX||win.scrollY))try{win.scrollTo(0,0);}catch(_){}
    update();schedule();
   },delay);
   wakeTimers.add(timer);
  }
 }
 function onResize(){update();schedule();}
 const bindings=[
  [win,'resize',onResize],
  [win,'orientationchange',onOrientationChange],
  [win.screen?.orientation,'change',onOrientationChange],
  [win,'scroll',schedule],
  [win.document,'focusin',schedule],
  [win.document,'focusout',schedule],
  [win,'pageshow',onWake],
  [win,'focus',onWake],
  [win,'fullscreenchange',onResize],
  [win.document,'visibilitychange',onWake],
  [viewport,'resize',onResize],
  [viewport,'scroll',schedule]
 ].filter(([target])=>typeof target?.addEventListener==='function');
 for(const [target,event,listener] of bindings)target.addEventListener(event,listener,{passive:true});
 // Chrome on iOS can settle its toolbar geometry without emitting resize.
 const watchdog=typeof win.setInterval==='function'?win.setInterval(schedule,250):null;
 update();
 return{update:schedule,dispose(){disposed=true;if(watchdog!==null)win.clearInterval(watchdog);probe?.remove();clearWakeTimers();for(const [target,event,listener] of bindings)target.removeEventListener(event,listener);}};
}

export function enableFullscreenOnPlay(win=window){
 const doc=win.document;
 const surface=doc.documentElement;
 if(!doc.fullscreenEnabled||typeof surface.requestFullscreen!=='function')return;
 if(win.navigator.standalone||win.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches)return;
 let requested=false,gesture=null;
 const playButton=event=>event.target.closest?.('button:is([data-ui="begin"],[data-start-game],[data-campaign-start],[data-room-action="start"],[data-hosted-play])');
 doc.addEventListener('pointerdown',event=>{gesture={button:playButton(event)};},{capture:true});
 doc.addEventListener('keydown',()=>{gesture=null;},{capture:true});
 doc.addEventListener('click',event=>{
  if(requested||!event.isTrusted||doc.fullscreenElement)return;
  const button=playButton(event);
  if(!button||button.disabled||(gesture&&gesture.button!==button))return;
  // Request during the trusted click, before the game starts loading.
  requested=true;
  surface.requestFullscreen({navigationUI:'hide'}).catch(()=>{requested=false;});
 },{capture:true});
}
