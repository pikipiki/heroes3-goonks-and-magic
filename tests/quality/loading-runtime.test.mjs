import {it, expect, vi, afterEach} from 'vitest';
import {formatBytes, createLoadingView} from '../../web/loading.mjs';
import {createLoadingState} from '../../web/loading-state.mjs';
import {localeSession} from '../../web/locale-state.mjs';

const defaultLanguage = localeSession.language;

afterEach(() => {
  document.body.replaceChildren();
  localeSession.language = defaultLanguage;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('formats bytes in French', () => {
  expect(formatBytes(2048)).toBe('2 Ko');
  expect(formatBytes(2097152)).toBe('2.0 Mo');
});

it('renders the latest download progress once per animation frame', () => {
  const statusHost = document.createElement('main');
  document.body.append(statusHost);
  const queuedFrames = [];
  vi.stubGlobal('requestAnimationFrame', (callback) => {
    queuedFrames.push(callback);
    return queuedFrames.length;
  });

  const pushProgress = createLoadingView(statusHost);
  const view = statusHost.querySelector('section#asset-loading');
  expect(view.getAttribute('aria-label')).toBe('Chargement du jeu');
  const title = view.querySelector('h2');
  const rows = view.querySelector('ul');

  const download = {
    phase: 'download',
    percent: 50,
    loaded: 524288,
    totalBytes: 1048576,
    speed: 204800,
    remaining: 4,
    total: 10,
    reused: 2,
    active: [
      {file: 'a/b.lod', size: 100, loaded: 50, state: 'verify', speed: 0},
      {file: 'c/d.lod', size: 100, loaded: 100, state: 'write', speed: 0},
      {file: 'e/f.lod', size: 0, loaded: 0, state: 'unpack', speed: 0},
      {file: 'g/h.lod', size: 100, loaded: 25, state: 'fetch', speed: 4096},
    ],
  };
  pushProgress(download);
  pushProgress({...download, percent: 60, loaded: 624288, remaining: 3});
  expect(queuedFrames).toHaveLength(1);
  queuedFrames.shift()();
  expect(title.textContent).toBe('Téléchargement du jeu');
  expect(view.querySelector('[data-loading-summary]').textContent).toBe('60.0 % · 610 Ko / 1.0 Mo');
  expect(rows.textContent).toContain('Vérification');
  expect(rows.textContent).toContain('Enregistrement');
  expect(rows.textContent).toContain('Extraction du lot');

  pushProgress({
    phase: 'save',
    percent: 90,
    loaded: 900,
    totalBytes: 1000,
    speed: 100,
    remaining: 1,
    total: 10,
    reused: 0,
    active: [],
  });
  queuedFrames.shift()();
  expect(title.textContent).toBe('Enregistrement sur cet appareil');

  pushProgress({
    phase: 'ready',
    percent: 100,
    loaded: 1000,
    totalBytes: 1000,
    speed: 0,
    remaining: 0,
    total: 10,
    reused: 0,
    active: [],
  });
  queuedFrames.shift()();
  expect(title.textContent).toBe('Données prêtes');
  expect(view.querySelector('[data-loading-detail]').textContent).toContain('Démarrage du moteur');
});

it('tracks loading state across startup, lobby reset, ready scenes and locales', () => {
  const rootElement = document.createElement('main');
  document.body.append(rootElement);
  const loadingState = createLoadingState(rootElement);
  const status = () => rootElement.querySelector('[role=status]');
  expect(status()).toBeNull();
  localeSession.language = 'fr';
  loadingState.update({mode: 'menu', sessionState: 1}, {starting: true});
  expect(rootElement.dataset.uiLoading).toBe('true');
  const statusElement = status();
  expect(statusElement.textContent).toContain('Chargement de l’aventure');

  loadingState.update({mode: 'dialog', sessionState: 5});
  expect(status()).toBe(statusElement);
  expect(statusElement.dataset.language).toBe('fr');

  localeSession.language = 'en';
  loadingState.update({mode: 'campaign-loading', sessionState: 1});
  expect(status()).toBe(statusElement);
  expect(statusElement.dataset.language).toBe('en');
  expect(statusElement.textContent).toContain('Loading adventure');

  loadingState.update({mode: 'dialog', dialogPresentation: {kind: 'info'}});
  expect(rootElement.dataset.uiLoading).toBe('false');
  expect(status()).toBeNull();

  loadingState.update({mode: 'lobby', sessionState: 1});
  expect(rootElement.dataset.uiLoading).toBe('false');
  expect(status()).toBeNull();

  loadingState.update({mode: 'loading', sessionState: 5});
  expect(status()).not.toBe(statusElement);
  expect(status().textContent).toContain('Loading adventure');
  loadingState.update({mode: 'map', sessionState: 6});
  expect(status()).toBeNull();
});
