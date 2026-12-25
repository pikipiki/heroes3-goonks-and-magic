import {describe, it, expect, vi, afterEach} from 'vitest';
import {
  NATIVE_BATTLE_REGION,
  BATTLE_HEX_VERTICES,
  fitNativeBattle,
  nativeBattleClose,
  paintMovementRange,
  battleFocus,
  paintBattleGrid,
  configureMobileBattle,
  drawUnit,
} from '../../web/battle-scene.mjs';
import {battleSpriteOcclusion, paintBattleFloor} from '../../web/battle-floor.mjs';

afterEach(() => {
  vi.restoreAllMocks();
  delete globalThis.goonkBattleSpriteBounds;
  delete globalThis.goonkBattleSpriteBoundsComplete;
});

function createBattleContext() {
  const calls = [];
  const context = {
    strokeStyle: '',
    fillStyle: '',
    lineWidth: 0,
    save: () => calls.push('save'),
    restore: () => calls.push('restore'),
    beginPath: () => calls.push('beginPath'),
    closePath: () => calls.push('closePath'),
    moveTo: (...args) => calls.push(['moveTo', ...args]),
    lineTo: (...args) => calls.push(['lineTo', ...args]),
    fill: () => calls.push('fill'),
    stroke: () => calls.push('stroke'),
    drawImage: (...args) => calls.push(['drawImage', ...args]),
  };

  return {calls, context};
}

describe('battle-scene layout and painting', () => {
  it('computes close/auto battle layout, focus fallbacks and unit atlas draws', () => {
    expect(NATIVE_BATTLE_REGION).toEqual({x: 0, y: 0, w: 800, h: 555});
    expect(BATTLE_HEX_VERTICES).toHaveLength(6);
    expect(nativeBattleClose(360, 640, 'auto')).toBe(true);
    expect(nativeBattleClose(640, 360, 'auto')).toBe(false);
    expect(nativeBattleClose(640, 360, 'close')).toBe(true);

    const portraitLayout = fitNativeBattle(360, 640, {x: 300, y: 200});
    const landscapeLayout = fitNativeBattle(800, 555, null, 'wide');

    expect(portraitLayout.scale).toBeGreaterThan(landscapeLayout.scale);

    const ally = {stackId: 2, id: 10, x: 120, y: 200, enemy: false};
    const enemy = {stackId: 3, id: 10, x: 500, y: 200, enemy: true};

    expect(battleFocus({}, {x: 1, y: 2})).toEqual({x: 1, y: 2});
    expect(battleFocus({focus: {x: 3, y: 4}})).toEqual({x: 3, y: 4});
    expect(battleFocus({activeStack: 2, battleUnits: [enemy, ally]})).toBe(ally);
    expect(battleFocus({activeUnit: {id: 10}, battleUnits: [enemy, ally]})).toBe(ally);
    expect(battleFocus({battleUnits: [enemy, ally]})).toBe(ally);
    expect(battleFocus({battleUnits: [enemy]}, null, {x: 9, y: 8})).toEqual({x: 9, y: 8});
    expect(battleFocus({})).toEqual({x: 400, y: 277});

    const drawn = createBattleContext();
    const atlas = {width: 1024, height: 1024};
    const idMap = new Map([[2, 9]]);

    expect(drawUnit(drawn.context, ally, atlas, idMap, 50, 60, 40)).toBe(true);
    expect(drawUnit(drawn.context, enemy, atlas, idMap, 50, 60, 40)).toBe(false);
    expect(drawUnit(drawn.context, ally, null, idMap, 50, 60, 40)).toBe(false);
  });

  it('paints battle grid and movement range while skipping occluded cells', () => {
    const layout = {dx: 0, dy: 0, x: 0, y: 0, scale: 1};
    const cells = [
      {hex: 1, x: 100, y: 150, reachable: true},
      {hex: 2, x: 300, y: 300, reachable: true},
      {hex: 3, x: 420, y: 300, reachable: false},
    ];
    const units = [{stackId: 1, x: 100, y: 150, occupied: [1]}];
    const moveCtx = createBattleContext();

    paintMovementRange(moveCtx.context, cells, layout, units, [{left: 290, right: 310, top: 290, bottom: 310}]);

    expect(moveCtx.calls.filter((entry) => entry === 'fill')).toHaveLength(0);

    const openMoveCtx = createBattleContext();

    paintMovementRange(openMoveCtx.context, cells, layout);

    expect(openMoveCtx.calls.filter((entry) => entry === 'fill')).toHaveLength(2);

    const gridCtx = createBattleContext();

    paintBattleGrid(gridCtx.context, cells, layout, units);

    expect(gridCtx.calls.filter((entry) => entry === 'closePath')).toHaveLength(2);

    const emptyCtx = createBattleContext();

    paintMovementRange(emptyCtx.context, null, layout);
    paintBattleGrid(emptyCtx.context, null, layout);

    expect(emptyCtx.calls.filter((entry) => entry === 'stroke')).toHaveLength(2);
  });

  it('configures mobile battle settings across missing, blank, valid and corrupt files', () => {
    const written = new Map();
    const fakeFs = {
      files: new Map(),
      readFile(path) {
        if (!this.files.has(path)) throw new Error('ENOENT');

        return this.files.get(path);
      },
      analyzePath(path) {
        return {exists: this.files.has(path)};
      },
      writeFile(path, content) {
        written.set(path, JSON.parse(content));
      },
    };
    const settingsPath = '/home/web_user/.config/vcmi/settings.json';

    configureMobileBattle(fakeFs, false);

    expect(written.size).toBe(0);

    configureMobileBattle(fakeFs, true);

    expect(written.get(settingsPath).battle.cellBorders).toBe(false);

    fakeFs.files.set(settingsPath, '   ');
    configureMobileBattle(fakeFs, true);

    expect(written.get(settingsPath).video.useHdTextures).toBe(false);

    fakeFs.files.set(settingsPath, JSON.stringify({video: {resolution: {width: 800}}}));
    configureMobileBattle(fakeFs, true);

    expect(written.get(settingsPath).video.resolution).toEqual({width: 800, scaling: 100});

    fakeFs.files.set(settingsPath, '{bad json');

    expect(() => configureMobileBattle(fakeFs, true)).toThrow();
  });
});

it('refuses engine settings that are not an object', () => {
  const writeFile = vi.fn();
  const files = {readFile: () => 'null', writeFile};

  expect(() => configureMobileBattle(files, true)).toThrow(TypeError);
  expect(writeFile).not.toHaveBeenCalled();
});

describe('battle-floor occlusion and painting', () => {
  it('uses the base sprite rectangle when no tracked stack is available', () => {
    expect(battleSpriteOcclusion(undefined, [
      {stackId: 5, x: 100, y: 120, w: 30, h: 40, renderX: 110, renderY: 130},
    ])).toEqual([{left: 80, right: 150, top: 100, bottom: 180}]);
  });

  it('handles a missing native grid while preserving the canvas state', () => {
    const {calls, context} = createBattleContext();
    const layout = {dx: 0, dy: 0, x: 0, y: 0, scale: 1};

    paintBattleGrid(context, undefined, layout, [{x: 100, y: 100, occupied: [12]}]);

    expect(calls).toEqual(['save', 'beginPath', 'stroke', 'stroke', 'restore']);
  });

  it('computes sprite occlusion boxes and guards tactical floor painting', () => {
    expect(battleSpriteOcclusion(null, null)).toEqual([]);

    const boxes = battleSpriteOcclusion(
      [{stackId: 5, x: 140, y: 160}],
      [
        {stackId: 4, x: 0, y: 0, w: 0, h: 10},
        {stackId: 5, x: 100, y: 120, w: 30, h: 40, renderX: 110, renderY: 130},
        {stackId: 6, x: 200, y: 200, w: 20, h: 20},
      ],
    );

    expect(boxes).toHaveLength(3);
    expect(boxes[1]).toEqual({left: 110, right: 180, top: 130, bottom: 210});

    const ctx = createBattleContext();
    const layout = {dx: 0, dy: 0, x: 0, y: 0, scale: 1};
    const readyState = {
      canAct: true,
      activeStack: 1,
      battleUnits: [{stackId: 1, x: 100, y: 100, enemy: false}],
      battleCells: [{hex: 9, x: 300, y: 300, reachable: true}],
    };
    const bounds = [{stackId: 1, x: 90, y: 80, w: 20, h: 20}];

    expect(paintBattleFloor(ctx.context, readyState, layout, [])).toBe(false);

    globalThis.goonkBattleSpriteBoundsComplete = false;

    expect(paintBattleFloor(ctx.context, readyState, layout, bounds)).toBe(false);

    globalThis.goonkBattleSpriteBoundsComplete = true;

    expect(paintBattleFloor(ctx.context, {...readyState, canAct: false}, layout, bounds)).toBe(false);
    expect(paintBattleFloor(ctx.context, {...readyState, autoCombat: true}, layout, bounds)).toBe(false);
    expect(paintBattleFloor(ctx.context, {...readyState, battleCamera: {active: true}}, layout, bounds)).toBe(false);

    globalThis.goonkBattleSpriteBounds = bounds;

    expect(paintBattleFloor(ctx.context, readyState, layout)).toBe(true);
    expect(paintBattleFloor(ctx.context, {canAct: true}, layout, bounds)).toBe(true);
  });
});
