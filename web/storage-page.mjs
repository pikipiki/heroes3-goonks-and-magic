import {useScreenComponents,decorateButton,renderMarkup,setClickHandler} from './ui/material-components.mjs';
import {disposeMaterialRoot} from './ui/mui-runtime.mjs';
import {ROOT} from './asset-cache.mjs';
import {translate} from './i18n.mjs';
import {GAME_NAME,formatStorage,formatStorageFiles,storageSummary,storageGuide,storageHelp,removeGameData,offlineShellCaches,removeOfflineShell,withStorageMaintenance,clearStorageFailed,isStorageFailed} from './game-storage.mjs';
import {opfsList,opfsUnlink,opfsFlush} from '../opfs-worker.js';
document.title=translate(document.title);
const root=document.querySelector('#storage-manager');renderMarkup(root,`<header><h1>${GAME_NAME}</h1><p>Stockage sur cet appareil</p></header>${storageGuide(location.hostname)}<dl class="storage-sizes"><div><dt>Fichiers du jeu</dt><dd id="game-size">Calcul en cours…</dd></div><div><dt>Sauvegardes à conserver</dt><dd id="save-size">Calcul en cours…</dd></div></dl><p id="storage-status" role="status" aria-live="polite"></p><section id="storage-actions"><button id="clear-game" disabled>Libérer l’espace du jeu</button><p>Le jeu, les cartes et les mods seront à télécharger lors de la prochaine ouverture. Tes sauvegardes et réglages restent sur cet appareil.</p><div id="clear-confirm" hidden><p><strong>Supprimer les fichiers téléchargés de Heroes Goonk ?</strong><br>Les sauvegardes sont conservées.</p><button id="confirm-clear">Oui, supprimer les fichiers du jeu</button><button id="cancel-clear">Annuler</button></div></section><a class="storage-return" href="./game.html">Ouvrir le jeu</a>`);
const content=document.createElement('div');content.className='storage-content';
for(const child of [...root.children])if(child.tagName!=='HEADER'&&!child.matches('.storage-return'))content.append(child);
const footer=document.createElement('footer'),link=root.querySelector('.storage-return');decorateButton(link);footer.append(link);root.append(content,footer);useScreenComponents(root);
const helpButton = root.querySelector('[data-menu=storage-help]');
const storageSizes = content.querySelector('.storage-sizes');
let browserHelp;
helpButton.setAttribute('aria-expanded', 'false');
setClickHandler(helpButton, () => {
 if (browserHelp) {
  disposeMaterialRoot(browserHelp, false);
  browserHelp.remove();
  browserHelp = undefined;
  helpButton.removeAttribute('aria-controls');
 } else {
  browserHelp = document.createElement('div');
  browserHelp.id = 'storage-browser-help';
  content.insertBefore(browserHelp, storageSizes);
  renderMarkup(browserHelp, storageHelp());
  helpButton.setAttribute('aria-controls', browserHelp.id);
 }
 helpButton.setAttribute('aria-expanded', String(Boolean(browserHelp)));
});
const status=root.querySelector('#storage-status'),button=root.querySelector('#clear-game'),confirm=root.querySelector('#clear-confirm');let busy=false;
async function refresh(){try{const value=storageSummary(await opfsList(ROOT));root.querySelector('#game-size').textContent=formatStorage(value.gameBytes);root.querySelector('#save-size').textContent=formatStorage(value.saveBytes)+' · '+formatStorageFiles(value.saveFiles);const failed=isStorageFailed(localStorage,sessionStorage);button.disabled=busy||(!value.gameFiles&&!(await offlineShellCaches()).length&&!failed)||!navigator.locks;if(failed&&!status.textContent)status.textContent='Le mode temporaire en mémoire est actif (espace de stockage restreint). Libère de l’espace sur ton appareil puis utilise « Libérer l’espace du jeu » pour réactiver l’installation permanente.';return value;}catch(error){status.textContent='Le stockage du jeu est indisponible depuis cette page. Utilise les réglages du navigateur indiqués ci-dessous.';button.disabled=true;}}
setClickHandler(button,()=>{confirm.hidden=false;button.hidden=true;root.querySelector('#confirm-clear').focus();});setClickHandler(root.querySelector('#cancel-clear'),()=>{confirm.hidden=true;button.hidden=false;button.focus();});
setClickHandler(root.querySelector('#confirm-clear'),async()=>{if(busy)return;busy=true;for(const b of confirm.querySelectorAll('button'))b.disabled=true;status.textContent='Suppression des fichiers du jeu…';try{const result=await withStorageMaintenance(navigator.locks,async()=>{const result=await removeGameData({opfs:{list:opfsList,unlink:opfsUnlink,flush:opfsFlush},storage:localStorage,onProgress:p=>{status.textContent='Suppression des fichiers du jeu… '+p.count+' / '+formatStorageFiles(p.total);}});await removeOfflineShell();clearStorageFailed(localStorage,sessionStorage);return result;});status.textContent=formatStorage(result.removedBytes)+' de données supprimées, ainsi que le cache hors ligne. Sauvegardes et réglages conservés. L’installation permanente sera retentée à la prochaine ouverture.';confirm.hidden=true;button.hidden=false;}catch(error){status.textContent=error.message;}finally{busy=false;for(const b of confirm.querySelectorAll('button'))b.disabled=false;await refresh();}});
refresh();
