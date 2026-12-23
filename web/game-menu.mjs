import {createMaterialSelects,createUIElement,useScreenComponents,renderMarkup} from './ui/material-components.mjs';
import {disposeMaterialRoot} from './ui/mui-runtime.mjs';
import {spellIconURL,warmSpellIcons} from './spell-icons.mjs';
import {mapTwoClicks,setMapTwoClicks} from './map-click-preferences.mjs';
import {defaultBattleView,setDefaultBattleView,battleOneClick,setBattleOneClick,spellOneClick,setSpellOneClick,battleLossEstimates,setBattleLossEstimates} from './battle-preferences.mjs';
import {isMobileLayout} from './mobile-render.mjs';
import {createTurnNotifications} from './turn-notifications.mjs';
import {mountHostedTurnNotifications, requestedHostedMatch} from './hosted-turn-notifications.mjs';
import {getLanguage,setLanguage} from './i18n.mjs';
import {MAP_SPEEDS,createMapSettings} from './map-settings.mjs';
import {BATTLE_SPEEDS,createBattleSpeed} from './battle-speed.mjs';
import {protectMenuButtons} from './menu-press.mjs';
import {bindPress} from './mobile-press.mjs';
import {installAudioRecovery} from './audio-recovery.mjs';
import {cheatCodes,unavailableReason} from './cheat-codes.mjs';
import {ROOT} from './asset-cache.mjs';
import {opfsList} from '../opfs-worker.js';
import {formatStorage,formatStorageFiles,storageSummary,storageGuide,storageHelp} from './game-storage.mjs';
const muteKey='heroes-goonk.audio-muted';
function createMenuChrome({title,content,status,hostedTitle,getState}){
  const navigation=document.createElement('nav');
  navigation.setAttribute('aria-label','Rubriques du menu');
  const footer=document.createElement('footer');
  footer.className='game-menu-return';
  footer.dataset.uiSourceDock='true';
  let navigationMarkup='',saveButton,saving=window.goonkAutosaveStatus?.phase==='saving';
  function focusTitle(){
    title.tabIndex=-1;
    title.focus({preventScroll:true});
    title.addEventListener('blur',()=>title.removeAttribute('tabindex'),{once:true});
  }
  function removeChrome(section){
    if(!section.isConnected)return;
    if(section.contains(document.activeElement))focusTitle();
    disposeMaterialRoot(section);
    section.remove();
  }
  function updateSaveButton(){
    if(!saveButton)return;
    const state=getState();
    saveButton.disabled=!state.autosaveAllowed||!!state.heroMoving||saving;
    saveButton.setAttribute('aria-busy',String(saving));
  }
  function renderNavigation(visible){
    if(!visible){
      removeChrome(navigation);
      navigationMarkup='';
      saveButton=undefined;
      return;
    }
    const state=getState();
    const hosted=!window.goonkMobileActive&&window.goonkHostedAlerts&&state.mode==='menu';
    const markup=[
      hosted?'<button data-menu="hosted-match">'+hostedTitle+'</button>':'',
      '<button data-menu="settings" aria-pressed="false">Réglages</button>',
      state.cheatsAllowed===false?'':'<button data-menu="cheats" aria-pressed="false">Codes de triche</button>',
      state.day?'<button data-menu="save" translate="no">'+(getLanguage()==='fr'?'Sauvegarder':'Save')+'</button>':'',
      '<button data-menu="storage" aria-pressed="false">Stockage du jeu</button>',
      state.day?'<button data-menu="new-game" class="new-game-in-session">New game</button>':'',
    ].join('');
    if(markup!==navigationMarkup){
      const focused=navigation.contains(document.activeElement);
      if(!navigation.isConnected)content.before(navigation);
      renderMarkup(navigation,markup,{stable:true});
      if(focused&&!navigation.contains(document.activeElement))focusTitle();
      navigationMarkup=markup;
      saveButton=navigation.querySelector('[data-menu=save]');
    }
    updateSaveButton();
  }
  function renderReturn(visible){
    if(!visible){removeChrome(footer);return;}
    if(footer.isConnected)return;
    status.before(footer);
    renderMarkup(footer,'<button data-menu="back">Back</button>');
  }
  return {
    render(page){
      renderNavigation(page==='home');
      renderReturn(page!=='home'&&page!=='new-game'&&page!=='cheats');
    },
    clear(){renderNavigation(false);renderReturn(false);},
    setSaving(pending){saving=pending;updateSaveButton();},
  };
}
function mountGameMenu(){
 warmSpellIcons();
 if(!document.querySelector('#mobile-app')&&isMobileLayout()){window.addEventListener('goonk-mobile-mounted',mountGameMenu,{once:true});return;}
 if(document.querySelector('#game-menu-toggle'))return;
  let state={},tab='home',initialAudioApplied=false,newGamePending=false,manualSaveRequested=false,pendingAudio=null,audioPhase='loading';
  let muted=false;try{muted=localStorage.getItem(muteKey)==='true';}catch{}
  const toggle=createUIElement('button');toggle.id='game-menu-toggle';toggle.textContent='☰';toggle.setAttribute('aria-label','Menu du jeu');
  const brand=document.querySelector('#mobile-app .mobile-brand');if(brand)brand.replaceWith(toggle);else document.body.append(toggle);
  const dialog=document.createElement('dialog');dialog.id='game-menu';useScreenComponents(dialog);dialog.setAttribute('aria-labelledby','game-menu-title');
  renderMarkup(dialog,'<header><h2 id="game-menu-title">Heroes Goonk</h2><button data-menu="close" data-native-click aria-label="Fermer le menu">✕</button></header><p class="autosave-status" aria-live="polite">Sauvegarde automatique : toutes les 10 secondes</p><div class="game-menu-body"></div><p class="game-menu-status" role="status"></p>');
  (document.querySelector('#mobile-viewport')||document.body).append(dialog);
  const onlineTurn=document.createElement('p');
  onlineTurn.className='desktop-online-turn';onlineTurn.setAttribute('role','status');
  const content=dialog.querySelector('.game-menu-body'),status=dialog.querySelector('.game-menu-status');
  const title=dialog.querySelector('#game-menu-title');
  content.addEventListener('change',event=>{if(event.target.matches('[data-map-one-click]')){setMapTwoClicks(!event.target.checked);}if(event.target.matches('[data-battle-one-click]'))setBattleOneClick(event.target.checked);if(event.target.matches('[data-spell-one-click]'))setSpellOneClick(event.target.checked);if(event.target.matches('[data-battle-loss-estimates]'))setBattleLossEstimates(event.target.checked);if(event.target.matches('[data-default-battle-view]'))setDefaultBattleView(event.target.value);});
  const command=(action,value=0,preview=0)=>window.Module?._vcmiMobileCommand?.(action,value,preview,0,0,0);
  const hostedTitle='Multijoueur sur serveur dédié';
  const chrome=createMenuChrome({title,content,status,hostedTitle,getState:()=>state});
  let hostedAlerts, hostedRequested;
  let requestedMatch = requestedHostedMatch();
  const turnNotifications=createTurnNotifications({language:getLanguage});
  const movement=createMapSettings({send:value=>command(46,value.moveTime,value.hideEnemyMoves?1:0)}),battleSpeed=createBattleSpeed(speed=>command(125,speed));
  const settingSelects=createMaterialSelects(dialog);
  const audio=installAudioRecovery({isMuted:()=>muted,onChange:info=>{audioPhase=info.phase;if(dialog.open&&tab==='settings')render();}});
  function openHostedMatch(requested=null){
    if(!window.goonkHostedAlerts||state.mode!=='menu')return;
    tab='hosted-match';
    hostedRequested=requested;
    status.textContent='';
    render(true);
    if(!dialog.open)dialog.showModal();
  }
  window.addEventListener('goonk-open-hosted-match',()=>openHostedMatch());
  window.addEventListener('goonk-hosted-link-lost',()=>{if(dialog.open)dialog.close();});
  function renderStorage(){
    content.dataset.view='storage';
    if(window.Module?.goonkTemporaryStorage){
      if(content.dataset.storage!=='temporary'){
        content.dataset.storage='temporary';
        renderMarkup(content,'Mode temporaire. Connexion requise et sauvegardes disponibles dans cet onglet uniquement.');
      }
      return;
    }
    if(content.dataset.storage!=='ready'){
      content.dataset.storage='ready';
      renderMarkup(content,storageGuide(location.hostname)+'<dl class="storage-sizes"><div><dt>Fichiers du jeu</dt><dd data-storage-game>Calcul en cours…</dd></div><div><dt>Sauvegardes</dt><dd data-storage-saves>Calcul en cours…</dd></div></dl><p>Pour libérer cet espace en gardant tes sauvegardes, ouvre la gestion du stockage. Elle ferme le jeu. Enregistre ta partie avant de continuer.</p><button class="storage-manage primary" data-menu="manage-storage">Quitter le jeu et gérer le stockage</button><div data-storage-warning aria-live="polite"></div>');
      const sizes=content.querySelector('.storage-sizes');
      opfsList(ROOT).then(entries=>{
        if(!sizes.isConnected)return;
        const value=storageSummary(entries);
        sizes.querySelector('[data-storage-game]').textContent=formatStorage(value.gameBytes);
        sizes.querySelector('[data-storage-saves]').textContent=formatStorage(value.saveBytes)+' · '+formatStorageFiles(value.saveFiles);
      }).catch(()=>{
        if(sizes.isConnected)for(const entry of sizes.querySelectorAll('dd'))entry.textContent='Mesure indisponible';
      });
    }
    const blocked=['battle','dialog'].includes(state.mode);
    content.querySelector('[data-menu=manage-storage]').disabled=blocked;
    const warning=content.querySelector('[data-storage-warning]');
    if(warning.hasChildNodes()!==blocked)renderMarkup(warning,blocked?'<p class="storage-combat">Termine le combat avant de libérer l’espace du jeu.</p>':'');
  }
  function render(opening=false){
    if(!opening&&!dialog.open)return;
    if(tab!=='hosted-match'&&hostedAlerts){hostedAlerts.dispose?.();hostedAlerts=undefined;}
    dialog.dataset.page=tab;
    title.textContent=({home:'Heroes Goonk','hosted-match':hostedTitle,settings:'Settings',cheats:'Cheat codes',storage:'Game storage','storage-help':'Storage help','new-game':'New game'})[tab];
    chrome.render(tab);
    if(tab==='home'){renderMarkup(content,'');delete content.dataset.view;delete content.dataset.storage;return;}
    if(tab==='storage-help'){delete content.dataset.storage;if(content.dataset.view!=='storage-help'){content.dataset.view='storage-help';renderMarkup(content,storageHelp());}return;}
    if(tab==='new-game')return;
    if(tab==='hosted-match'){
      if(content.dataset.view!=='hosted-match'){
        content.dataset.view='hosted-match';
        delete content.dataset.storage;
        disposeMaterialRoot(content);
        content.replaceChildren();
        hostedAlerts=mountHostedTurnNotifications(content,window.goonkHostedAlerts,getLanguage,()=>dialog.close(),hostedRequested);
      }
      return;
    }
    if(tab==='storage'){renderStorage();return;}
    delete content.dataset.storage;
    if(tab==='settings'){
      if(content.dataset.view!=='settings'){
        content.dataset.view='settings';renderMarkup(content,'<label class="language-setting setting-select">Language<select data-language><option value=en>English</option><option value=fr>Français</option></select></label><p>Native game text uses this language the next time you open the game.</p><section class="map-movement-settings"><h3>Déplacements sur la carte</h3><label class="setting-toggle"><input type="checkbox" data-map-one-click><img class="setting-icon" width="36" height="36" src="'+spellIconURL(8)+'" alt="" aria-hidden="true"><span>Déplacement en un clic</span></label><p>Activé : un clic sur une destination part directement. Désactivé : premier clic pour afficher le trajet, second clic pour partir. Réglage conservé sur cet appareil.</p><label class="map-speed-label setting-select">Vitesse de marche des héros<select data-map-speed aria-label="Vitesse de marche des héros">'+MAP_SPEEDS.map(speed=>'<option value="'+speed.value+'">'+speed.label+'</option>').join('')+'</select></label><p>La vitesse choisie s’applique à tes héros et à tes adversaires.</p><label class="setting-toggle"><input type="checkbox" data-hide-enemy aria-describedby="enemy-movement-help"><img class="setting-icon" width="36" height="36" src="'+spellIconURL(4)+'" alt="" aria-hidden="true"><span>Masquer les déplacements ennemis</span></label><p id="enemy-movement-help"></p><p class="map-settings-health" role="status"></p></section>'+'<section class="battle-view-setting"><h3>Déplacements en combat</h3><label class="setting-toggle"><input type="checkbox" data-battle-one-click><img class="setting-icon" width="36" height="36" src="'+spellIconURL(53)+'" alt="" aria-hidden="true"><span>Déplacement des troupes en un clic</span></label><p>Activé : touche une case accessible pour y déplacer la troupe. Désactivé : premier clic pour voir le trajet, second clic pour partir.</p><label class="setting-select">Vitesse des combats<select data-battle-speed aria-label="Vitesse des combats">'+BATTLE_SPEEDS.map(speed=>'<option value="'+speed.value+'">'+speed.label+'</option>').join('')+'</select></label><p>Animation des déplacements et des attaques. Réglage conservé sur cet appareil.</p><h3>Sélection des sorts</h3><label class="setting-toggle"><input type="checkbox" data-spell-one-click><img class="setting-icon" width="36" height="36" src="'+spellIconURL(15)+'" alt="" aria-hidden="true"><span>Sélection des sorts en un clic</span></label><p>Activé : touche un sort pour choisir sa cible immédiatement. Désactivé : consulte sa fiche, puis appuie sur « Choisir une cible » ou « Lancer le sort ». Réglage conservé sur cet appareil.</p><h3 data-loss-heading></h3><label class="setting-toggle"><input type="checkbox" data-battle-loss-estimates aria-describedby="battle-loss-help"><span data-loss-label></span></label><p id="battle-loss-help"></p><h3>Vue de combat par défaut</h3><label class="setting-select">Champ de bataille<select data-default-battle-view><option value=classic>Vue classique</option><option value=vertical>Vue verticale</option></select></label><p>Pour les prochains combats en portrait. Réglage conservé sur cet appareil.</p></section><h3>Musique et effets sonores</h3><p>Ce réglage est conservé sur cet appareil.</p><button class="sound-toggle primary" data-menu="sound" role="switch" aria-label="Son"></button><p class="audio-health" role="status"></p><h3 data-turn-heading></h3><button data-menu="turn-notifications" role="switch"></button><p data-turn-help></p>');
        content.scrollTop=0;
      }
      content.querySelector('[data-language]').value=getLanguage();
      content.querySelector('[data-default-battle-view]').value=defaultBattleView();
      content.querySelector('[data-battle-one-click]').checked=battleOneClick();
      content.querySelector('[data-spell-one-click]').checked=spellOneClick();
      content.querySelector('[data-battle-loss-estimates]').checked=battleLossEstimates();
      content.querySelector('[data-loss-heading]').textContent=getLanguage()==='fr'?'Prévisions de combat':'Battle predictions';
      content.querySelector('[data-loss-label]').textContent=getLanguage()==='fr'?'Estimation des pertes et des soins':'Casualty and healing estimates';
      content.querySelector('#battle-loss-help').textContent=getLanguage()==='fr'?'Affiche les pertes estimées par frappe et par sort. Les soins montrent les PV restaurés en vert, et les résurrections le nombre de créatures récupérables. Hors effets aléatoires, frappes supplémentaires et ripostes ; la fourchette peut varier selon la case d’attaque. Conservé sur cet appareil.':'Shows estimated casualties from attacks and spells. Healing shows restored HP in green, and resurrection the number of creatures that can return. Excludes random effects, additional strikes and retaliation; the range can vary with the attack hex. Saved on this device.';
      content.querySelector('[data-map-one-click]').checked=!mapTwoClicks();
      const prefs=movement.current,speed=content.querySelector('[data-map-speed]'),hide=content.querySelector('[data-hide-enemy]');speed.disabled=hide.disabled=!prefs.ready;if(!speed.closest('label').contains(document.activeElement))speed.value=String(prefs.moveTime);hide.checked=prefs.hideEnemyMoves;
      const pace=content.querySelector('[data-battle-speed]');pace.disabled=!battleSpeed.current.ready;if(!pace.closest('label').contains(document.activeElement))pace.value=String(battleSpeed.current.speed);
      const help=content.querySelector('#enemy-movement-help');
      const message=prefs.hideEnemyMoves?'Les adversaires jouent normalement, sans animation de marche ni suivi de caméra.':prefs.moveTime===0?'La caméra suit les héros ennemis visibles. La vitesse instantanée saute l’animation de marche.':'La caméra suit les héros ennemis pendant leur tour, dans les zones visibles de la carte.';
      if(help._sourceText!==message){help._sourceText=message;help.textContent=message;}
      settingSelects.update();
      content.querySelector('.map-settings-health').textContent=!prefs.ready?'Chargement des réglages…':prefs.pending?'Application des réglages…':'Réglages conservés sur cet appareil.';
      const button=content.querySelector('[data-menu=sound]');button.textContent=muted?'🔇 Son coupé':'🔊 Son activé';button.setAttribute('aria-checked',String(!muted));button.setAttribute('aria-busy',String(pendingAudio!==null));button.disabled=!initialAudioApplied||pendingAudio!==null;
      content.querySelector('.audio-health').textContent=muted?'Musique et effets coupés.':audioPhase==='paused'?'Audio en pause. Coupe puis réactive le son avec ce bouton.':audioPhase==='closed'?'Audio indisponible : recharge le jeu.':audioPhase==='loading'?'Initialisation audio…':state.soundVolume===0&&state.musicVolume===0?'Volume du jeu à zéro. Coupe puis réactive le son avec ce bouton.':'Audio du jeu prêt.';
      const fr=getLanguage()==='fr', alerts=content.querySelector('[data-menu=turn-notifications]');
      content.querySelector('[data-turn-heading]').textContent=fr?'Notifications de tour':'Turn notifications';
      alerts.textContent=turnNotifications.enabled?(fr?'Notifications activées':'Notifications on'):(fr?'Activer les notifications':'Enable notifications');
      alerts.setAttribute('aria-checked',String(turnNotifications.enabled));
      alerts.disabled=!turnNotifications.supported||turnNotifications.pending;
      content.querySelector('[data-turn-help]').textContent=fr
        ?'Alertes en multijoueur quand le jeu tourne en arrière-plan. Sur iPhone, ouvre le jeu depuis l’écran d’accueil.'
        :'Alerts during online games while the game is running in the background. On iPhone, open the game from the Home Screen.';
    }else{
      const context=state.townName||state.selectedTownName||state.heroName||'Aucune partie sélectionnée';
      const html='<p>'+escape(context)+'</p><p>Utiliser un code marque cette partie comme trichée.</p>'+cheatCodes.map(cheat=>{
        const reason=unavailableReason(cheat,state);
        return '<article class="game-cheat"><h3>'+cheat.title+'</h3><p>'+cheat.description+'</p><code>'+cheat.code+'</code><button data-cheat="'+cheat.id+'" '+(reason?'disabled':'')+' aria-label="'+escape('Appliquer : '+cheat.title)+'">'+(reason||'Appliquer')+'</button></article>';
      }).join('');
      if(content.dataset.view!=='cheats'||content._sourceMarkup!==html){
        content.dataset.view='cheats';content._sourceMarkup=html;renderMarkup(content,html);
      }
    }
  }
  const enable=()=>{if(window.Module?._vcmiMobileEnable)window.Module._vcmiMobileEnable(window.goonkMobileActive?1:2);};
  const timer=setInterval(()=>{enable();if(initialAudioApplied)clearInterval(timer);},250);
  window.addEventListener('goonk-state',event=>{
    state=event.detail;movement.observe(state.mapSettings);battleSpeed.observe(state.battleSpeed);
    const waiting=!isMobileLayout()&&state.onlineGame&&state.mode==='map'&&!state.turn;
    if(waiting){
      if(!onlineTurn.isConnected)document.body.append(onlineTurn);
      const text=getLanguage()==='fr'?'Tour de l’autre joueur…':'Waiting for the other player’s turn…';
      if(onlineTurn.textContent!==text)onlineTurn.textContent=text;
    }else{onlineTurn.remove();onlineTurn.textContent='';}
    void turnNotifications.update(state);
    if(newGamePending&&['connecting','lobby','menu'].includes(state.mode)){newGamePending=false;dialog.close();}
    if(!initialAudioApplied){initialAudioApplied=true;if(muted){pendingAudio=true;command(28,1);}}
    else if(pendingAudio!==null){if(state.audioMuted===pendingAudio)pendingAudio=null;}
    else if(typeof state.audioMuted==='boolean')muted=state.audioMuted;
    audio.observe();
    if(requestedMatch&&window.goonkHostedAlerts&&state.mode==='menu'&&window.Module?._vcmiJoinHostedMatch){
      openHostedMatch(requestedMatch);requestedMatch=null;
    }
    if(dialog.open)render();
    window.goonkGameMenuState={muted,ready:initialAudioApplied,native:state};
  });
  window.addEventListener('goonk-autosave-status',e=>{const s=e.detail;dialog.querySelector('.autosave-status').textContent=s.phase==='error'?'Sauvegarde automatique : '+s.error:s.phase==='saving'?'Sauvegarde automatique en cours…':s.deferred?'Combat en cours : sauvegarde différée'+(s.lastSaved?' · dernière à '+new Date(s.lastSaved).toLocaleTimeString(getLanguage()==='fr'?'fr-FR':'en-GB'):''):s.lastSaved?'Sauvegarde automatique : '+new Date(s.lastSaved).toLocaleTimeString(getLanguage()==='fr'?'fr-FR':'en-GB')+' · cycle 10 s':'Sauvegarde automatique : cycle 10 s · en attente d’un état enregistrable';});
  window.addEventListener('goonk-autosave-status',event=>{
    const result=event.detail,french=getLanguage()==='fr';
    chrome.setSaving(result.phase==='saving');
    if(manualSaveRequested&&result.phase!=='saving'){
      manualSaveRequested=false;status.textContent=result.phase==='saved'?(french?'Partie sauvegardée.':'Game saved.'):result.phase==='error'?(result.error||(french?'Échec de la sauvegarde.':'Save failed.')):(french?'Sauvegarde indisponible pour le moment.':'Saving is unavailable right now.');
    }
  });
  window.addEventListener('goonk-language',()=>{if(dialog.open&&tab==='home')chrome.render(tab);});
  const menuPresses=protectMenuButtons(dialog,activateMenuButton,{nativeClick:true});
  bindPress(toggle,()=>{menuPresses.cancel();tab='home';render(true);status.textContent='';if(!dialog.open)dialog.showModal();});
  function activateMenuButton(button){
    if(hostedAlerts?.activate(button))return;
    if(button.dataset.cheat!==undefined){const cheat=cheatCodes.find(x=>x.id===Number(button.dataset.cheat));command(29,cheat.id);status.textContent='Code envoyé au moteur : '+cheat.code;return;}
    const action=button.dataset.menu;
    if(action==='hosted-match'){openHostedMatch();return;}
    if(action==='back'&&tab==='hosted-match'){
      if(hostedAlerts?.back())return;
      if(window.goonkMobileActive){dialog.close();return;}
    }
    if(action==='back'){
      const previousTab=tab;
      tab=tab==='storage-help'?'storage':'home';
      delete content.dataset.view;
      render();
      dialog.querySelector('[data-menu="'+previousTab+'"]')?.focus({preventScroll:true});
      return;
    }
    if(action==='storage-help'){tab='storage-help';render();return;}
    if(action==='save'){manualSaveRequested=true;status.textContent=getLanguage()==='fr'?'Sauvegarde en cours…':'Saving…';window.dispatchEvent(new Event('goonk-save-now'));return;}
    if(action==='new-game'){tab='new-game';render();content.dataset.view='new-game';renderMarkup(content,'<section class="ui-form-stack"><h3>Retourner au menu principal ?</h3><p>The current session will end. Your existing saved games will be kept. Save first if you want to keep your latest progress.</p><div class="menu-confirm-actions ui-action-group"><button data-menu=confirm-new-game'+(newGamePending?' disabled aria-busy="true"':'')+'>Retour au menu principal</button></div></section>');return;}
    if(action==='confirm-new-game'){
      if(newGamePending||!state.day||!window.Module?._vcmiMobileCommand)return;
      newGamePending=true;button.disabled=true;button.setAttribute('aria-busy','true');command(71);return;
    }
    if(action==='close'){menuPresses.cancel();dialog.close();toggle.focus({preventScroll:true});return;}
    if(action==='manage-storage'&&!['battle','dialog'].includes(state.mode)){location.assign(new URL('../storage.html',import.meta.url));return;}
    if(action==='settings'||action==='cheats'||action==='storage'){tab=action;status.textContent='';render();}
    if(action==='turn-notifications'){
      const change=turnNotifications.toggle();
      render();
      void change.then(enabled=>{
        const fr=getLanguage()==='fr';
        status.textContent=enabled?(fr?'Notifications activées.':'Notifications enabled.')
          :(fr?'Notifications désactivées. Vérifie l’autorisation du navigateur si nécessaire.':'Notifications off. Check browser permissions if needed.');
        render();
      });
      return;
    }
    if(action==='sound'){muted=!muted;pendingAudio=muted;try{localStorage.setItem(muteKey,String(muted));}catch{}command(28,muted?1:0);if(!muted)void audio.resume({repair:true}).then(ok=>{if(ok&&!muted)command(28,0,1);if(!muted)status.textContent=ok?'Son réactivé.':'Coupe puis réactive le son pour relancer l’audio.';});audio.observe();render();status.textContent=muted?'Musique et effets coupés.':'Son demandé : reprise de l’audio…';}

  }
  dialog.addEventListener('change',event=>{if(event.target.matches('[data-language]')){setLanguage(event.target.value);return;}if(event.target.matches('[data-battle-speed]')){const stored=battleSpeed.change(Number(event.target.value));render();status.textContent=stored?'Vitesse des combats mise à jour.':'Réglages appliqués pour cette session.';return;}if(event.target.matches('[data-map-speed],[data-hide-enemy]')){const patch=event.target.matches('[data-map-speed]')?{moveTime:Number(event.target.value)}:{hideEnemyMoves:event.target.checked};const stored=movement.change(patch);render();status.textContent=stored?'Réglages de déplacement mis à jour.':'Réglages appliqués pour cette session.';}});
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    tab='home';
    chrome.clear();
    hostedAlerts?.dispose?.();
    hostedAlerts=undefined;
    disposeMaterialRoot(content);
    content.replaceChildren();
    delete content.dataset.view;
    delete content.dataset.storage;
    settingSelects.update();
  });
  dialog.addEventListener('keydown',event=>event.stopPropagation());
}
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountGameMenu);else mountGameMenu();
