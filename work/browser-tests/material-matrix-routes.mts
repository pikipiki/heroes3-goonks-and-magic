import { existsSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import { readBrowserModuleFromRevision } from './git-browser-reference.mts'
import { routeSupplementalScreenAssets } from './material-screen-cases.mjs'
import { finishLaunch } from './menu-launch-screen-cases.mts'

import type { Page } from 'playwright'
import type { MatrixRouteOptions } from './material-matrix-routes.types.mts'

const styles = [
  'mobile',
  'battle-result',
  'loading',
  'game-menu',
  'h3-theme',
  'session-recovery',
  'mobile-upgrade',
  'marketplace',
  'online-login',
  'online-lobby',
]

const launchDriver = `
${finishLaunch}
let previousState;
window.addEventListener('goonk-state',({detail})=>{
 const arrivals=finishLaunch(previousState,detail);
 previousState=undefined;
 for(const state of arrivals)window.dispatchEvent(new CustomEvent('goonk-state',{detail:state}));
 previousState=detail;
},true);
`

const gameMenuTitles =
  /^(?:Héros Goonk|Heroes Goonk|Réglages|Settings|Codes de triche|Cheat codes|Stockage du jeu|Game storage|Aide au stockage|Storage help|Nouvelle partie|New game|Multijoueur sur serveur dédié|Multiplayer on a dedicated server)$/u

export async function closeGameMenu(page: Page): Promise<void> {
  const menu = page.getByRole('dialog', { name: gameMenuTitles })

  if (await menu.count()) {
    await menu
      .getByRole('button', { name: /^(?:Fermer|Close)$/u })
      .press('Enter')
    await menu.waitFor({ state: 'detached' })
  }
}

export function fixtureMarkup(desktop: boolean): string {
  const sheets = styles
    .map((name) => `<link rel=stylesheet href=/web/${name}.css>`)
    .join('')
  const setup = desktop
    ? 'window.goonkHostedAlerts={endpoint:"https://hosted.example.test",publicKey:"AA"};'
    : ''
  const interfaceModules = (desktop ? ['game-menu'] : ['mobile', 'game-menu'])
    .map((name) => `<script type=module src=/web/${name}.mjs></script>`)
    .join('')
  return `<!doctype html><html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">${sheets}<canvas id=canvas width=800 height=600></canvas><script>window.calls=[];Module={_vcmiOnlineRoomAction(){},_vcmiMobileEnable(){},_vcmiMobileCommand(...args){calls.push(args)},_vcmiMobilePointer(){}};${setup}${launchDriver}</script>${interfaceModules}`
}

export async function installMatrixRoutes(
  page: Page,
  { fixtureUrl, desktop, before, reference, matrixCases }: MatrixRouteOptions,
): Promise<void> {
  await page.route('**/web/**', (route) => {
    const resource = new URL(route.request().url()).pathname.split('/web/')[1]
    if (resource === undefined) {
      throw new Error('Missing web resource in the matrix route')
    }

    const file = resolve('web', resource)
    if (before && /\.(mjs|css)$/.test(file)) {
      try {
        const logicalName = relative(process.cwd(), file)
        const body = readBrowserModuleFromRevision(reference, logicalName)
        const contentType = file.endsWith('.css')
          ? 'text/css'
          : 'text/javascript'
        return route.fulfill({ body, contentType })
      } catch {}
    }
    const stored = findBrowserModuleFile(process.cwd(), file)

    return existsSync(stored) ? route.fulfill({ path: stored }) : route.abort()
  })
  await routeSupplementalScreenAssets(page, matrixCases)
  await page.route('**/opfs-worker.js', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: 'export const opfsList=async()=>({}),opfsUnlink=async()=>{},opfsFlush=async()=>{};',
    }),
  )
  await page.route(fixtureUrl, (route) =>
    route.fulfill({ contentType: 'text/html', body: fixtureMarkup(desktop) }),
  )
}
