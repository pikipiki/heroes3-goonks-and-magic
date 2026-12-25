import {describe, it, expect, vi, afterEach} from 'vitest';
import {paintBuildingOutline} from '../../web/image-outline.mjs';
import {difficultyIcon, warmSetupChoiceIcons} from '../../web/setup-choice-icons.mjs';
import {factionArtPaths, factionArt} from '../../web/faction-art.mjs';
import {
  mapOverviewGeometry,
  mapOverviewTarget,
  mapOverviewViewport,
  paintMapOverview,
} from '../../web/map-overview.mjs';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function createRecordingCanvas(width = 64, height = 64) {
  const calls = [];
  const context = {
    canvas: {width, height},
    globalCompositeOperation: '',
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 0,
    imageSmoothingEnabled: true,
    save: () => calls.push(['save']),
    restore: () => calls.push(['restore']),
    fillRect: (...args) => calls.push(['fillRect', ...args]),
    strokeRect: (...args) => calls.push(['strokeRect', ...args]),
    drawImage: (...args) => calls.push(['drawImage', ...args]),
  };

  return {calls, context};
}

describe('paintBuildingOutline', () => {
  it('caches a tinted silhouette mask and draws full or cropped outlines', () => {
    const maskCanvas = {
      width: 0,
      height: 0,
      getContext: () => ({
        globalCompositeOperation: '',
        fillStyle: '',
        drawImage: vi.fn(),
        fillRect: vi.fn(),
      }),
    };
    const createElement = vi.fn(() => maskCanvas);

    vi.stubGlobal('document', {createElement});

    const target = createRecordingCanvas(100, 100);
    const picture = {naturalWidth: 40, naturalHeight: 20};

    paintBuildingOutline(target.context, picture, 10, 12, 40, 20);

    expect(createElement).toHaveBeenCalledTimes(1);
    expect(target.calls.filter(([name]) => name === 'drawImage')).toHaveLength(9);

    const fallbackPicture = {width: 24, height: 16};

    paintBuildingOutline(target.context, fallbackPicture, 0, 0, 24, 16, '#00ff00', [0.25, 0.5, 0.5, 0.5]);
    paintBuildingOutline(target.context, picture, 5, 5, 20, 10, '#ff453d', [0, 0, 1, 1]);

    expect(createElement).toHaveBeenCalledTimes(2);

    const lastCall = target.calls.at(-1);

    expect(lastCall[0]).toBe('drawImage');
    expect(lastCall).toHaveLength(10);
  });
});

it('refuses an outline when the browser gives no drawing context', () => {
  const createElement = () => ({getContext: () => null});

  vi.stubGlobal('document', {createElement});

  const {calls, context} = createRecordingCanvas();

  expect(() =>
    paintBuildingOutline(context, {width: 24, height: 16}, 0, 0, 24, 16),
  ).toThrow(TypeError);
  expect(calls).toEqual([]);
});

it('shows no camera frame when the adventure view has no surface', () => {
  const region = {x: 0, y: 0, w: 100, h: 100};
  const map = {rect: region, view: {...region, w: 0}, viewport: region, width: 100, height: 100};

  expect(mapOverviewViewport(map, region, 200, 200)).toBeNull();
});

describe('setup choice icons and spell icons', () => {
  it('clamps difficulty icons and warms setup choice icons once', async () => {
    const lowest = difficultyIcon(-2);
    const highest = difficultyIcon(99);

    expect(lowest).toBe(difficultyIcon('invalid'));
    expect(highest).toBe(difficultyIcon(4));
    expect(lowest).not.toBe(highest);

    let decodeCount = 0;

    class StubImage {
      set src(value) {
        this.loadedSrc = value;
      }
      decode() {
        decodeCount += 1;

        return decodeCount === 1 ? Promise.reject(new Error('decode')) : Promise.resolve();
      }
    }

    vi.stubGlobal('Image', StubImage);

    await warmSetupChoiceIcons();
    await warmSetupChoiceIcons();

    expect(decodeCount).toBe(5);
  });

  it('resolves bundled or fallback spell URLs and warms icons safely', async () => {
    vi.resetModules();
    vi.stubGlobal('Image', undefined);

    const noImageModule = await import('../../web/spell-icons.mjs');

    expect(noImageModule.spellIconURL(0)).toMatch(/^data:image\/png;base64,/);
    expect(noImageModule.spellIconURL(99999)).toBe('./web/h3-theme/spells/99999.png');

    noImageModule.warmSpellIcons();

    vi.resetModules();

    let createdCount = 0;

    class StubSpellImage {
      constructor() {
        createdCount += 1;
      }
      set src(value) {
        this.loadedSrc = value;
      }
      decode() {
        return createdCount === 1 ? Promise.reject(new Error('bad')) : Promise.resolve();
      }
    }

    vi.stubGlobal('Image', StubSpellImage);

    const warmModule = await import('../../web/spell-icons.mjs');

    warmModule.warmSpellIcons();

    const firstPassCount = createdCount;

    expect(firstPassCount).toBeGreaterThan(0);

    warmModule.warmSpellIcons();

    expect(createdCount).toBe(firstPassCount);
  });
});

describe('factionArt', () => {
  it('builds backdrop and crest paths for goonk, classic towns, random and fallback', () => {
    expect(factionArtPaths({id: 9, key: 'goonk:goonk'})).toEqual([
      './web/h3-theme/lobby/goonk.webp',
      './web/h3-theme/lobby/goonk-castle.webp',
    ]);
    expect(factionArtPaths({id: 0, key: 'core:castle'})).toEqual([
      './web/h3-theme/lobby/castle.webp',
      './web/town/castle/structures/castle.webp',
    ]);
    expect(factionArtPaths({id: -1, key: 'core:random'})).toEqual([
      './web/h3-theme/stone.png',
      './web/h3-theme/random-castle.svg',
    ]);
    expect(factionArtPaths()).toEqual([
      './web/h3-theme/stone.png',
      './web/h3-theme/town-fort.png',
    ]);

    const markup = factionArt({id: 0, key: 'core:tower'});

    expect(markup).toContain('./web/h3-theme/lobby/tower.webp');
    expect(markup).toContain('./web/town/tower/structures/castle.webp');
  });
});

describe('mapOverview helpers', () => {
  const sampleMap = {
    level: 0,
    width: 100,
    height: 100,
    rect: {x: 600, y: 20, w: 144, h: 144},
    view: {x: 0, y: 0, w: 600, h: 550},
    viewport: {x: 10, y: 20, w: 40, h: 30},
  };

  it('computes overview geometry, targets and viewport clamping', () => {
    expect(mapOverviewGeometry(null, 200, 100)).toBeNull();
    expect(mapOverviewGeometry({rect: {x: 0, y: 0, w: 0, h: 10}}, 200, 100)).toBeNull();
    expect(mapOverviewGeometry(sampleMap, 0, 100)).toBeNull();
    expect(mapOverviewGeometry(sampleMap, 288, 144)).toEqual({x: 72, y: 0, w: 144, h: 144});

    expect(mapOverviewTarget(sampleMap, 10, 10, 288, 144)).toBeNull();
    expect(mapOverviewTarget(sampleMap, Number.NaN, 10, 288, 144)).toBeNull();
    expect(mapOverviewTarget(sampleMap, 72, 0, 288, 144)).toEqual({x: 600, y: 20});
    expect(mapOverviewTarget(sampleMap, 216, 144, 288, 144)).toEqual({x: 743, y: 163});

    expect(mapOverviewViewport(sampleMap, null, 288, 144)).toBeNull();
    expect(mapOverviewViewport(sampleMap, {x: 700, y: 0, w: 50, h: 50}, 288, 144)).toBeNull();

    const outOfRange = {...sampleMap, viewport: {x: 120, y: 0, w: 10, h: 10}};

    expect(mapOverviewViewport(outOfRange, {x: 0, y: 0, w: 600, h: 550}, 288, 144)).toBeNull();

    const frame = mapOverviewViewport(sampleMap, {x: 0, y: 0, w: 600, h: 550}, 288, 144);

    expect(frame.w).toBeGreaterThan(0);
    expect(frame.h).toBeGreaterThan(0);
  });

  it('paints the minimap from source framebuffer or pre-rendered atlas', () => {
    const emptyCanvas = createRecordingCanvas(200, 200);

    paintMapOverview(emptyCanvas.context, {width: 800, height: 600}, null, null);

    expect(emptyCanvas.calls).toHaveLength(0);

    const sourceCanvas = createRecordingCanvas(288, 144);
    const source = {width: 1600, height: 1200};

    vi.stubGlobal('window', {goonkMinimapLevel: 1, goonkMinimapAtlas: {width: 144, height: 144}});
    paintMapOverview(sourceCanvas.context, source, sampleMap, {x: 0, y: 0, w: 600, h: 550});

    expect(sourceCanvas.calls.some(([name, image]) => name === 'drawImage' && image === source)).toBe(true);
    expect(sourceCanvas.calls.filter(([name]) => name === 'strokeRect')).toHaveLength(2);

    const atlasCanvas = createRecordingCanvas(288, 144);
    const atlas = {width: 144, height: 144};

    vi.stubGlobal('window', {goonkMinimapLevel: 0, goonkMinimapAtlas: atlas});
    paintMapOverview(atlasCanvas.context, source, sampleMap, null);

    expect(atlasCanvas.calls.some(([name, image]) => name === 'drawImage' && image === atlas)).toBe(true);
    expect(atlasCanvas.calls.filter(([name]) => name === 'strokeRect')).toHaveLength(0);
  });
});
