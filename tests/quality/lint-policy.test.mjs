import {fileURLToPath} from 'node:url';
import {ESLint} from 'eslint';
import {expect, it, vi} from 'vitest';
import configuration from './eslint.config.mjs';

const repository = fileURLToPath(new URL('../..', import.meta.url));
const eslint = new ESLint({cwd: repository, overrideConfigFile: true, overrideConfig: configuration});

const violations = async (source, extension = 'mjs') => {
  const [report] = await eslint.lintText(source, {filePath: `src/quality-probe.${extension}`});

  return report.messages.map(message => message.ruleId);
};

it('rejects one and two character bindings in JavaScript and TypeScript', async () => {
  expect(await violations('const x = 1; const id = 2;')).toEqual(['id-length', 'id-length']);
  expect(await violations('const id: number = 2;', 'mts')).toEqual(['id-length']);
  expect(await violations('const {id} = hero; const {hp = 1} = creature;'))
    .toEqual(['no-restricted-syntax', 'id-length']);
  expect(await violations('const hero = {id: 2}; const {id: heroId} = hero;')).toEqual([]);
});

it('allows a single level of ternary in TypeScript', async () => {
  expect(await violations('const label = ready ? 1 : 2;', 'mts')).toEqual([]);

  for (const extension of ['ts', 'mts', 'cts', 'tsx'])
    expect(await violations('const label = ready ? 1 : late ? 2 : 3;', extension)).toEqual(['no-nested-ternary']);
});

it.each([
  'command(42, creature);',
  'session.command(43);',
  'sendMenuCommand(71);',
  'engine?._vcmiMobileCommand?.(34, saveId);',
])('rejects an engine order sent as a number: %s', async (source) => {
  expect(await violations(source, 'mts')).toEqual(['no-restricted-syntax']);
});

it.each([
  'window.Module?._vcmiMobileEnable?.(display);',
  "window.addEventListener('goonk-state', receive);",
  "window.removeEventListener('goonk-state', receive);",
  "window.dispatchEvent(new CustomEvent('goonk-state'));",
  'const atlas = window.goonkPortraitAtlas;',
  'const { goonkArtifactIds: cells } = window;',
])('keeps engine access in its folder: %s', async (source) => {
  const report = async (filePath) => {
    const [{messages}] = await eslint.lintText(source, {filePath});

    return messages.map(({ruleId}) => ruleId);
  };

  expect(await report('web/quality-probe.mjs')).toEqual(['no-restricted-syntax']);
  expect(await report('web/engine/quality-probe.mjs')).toEqual([]);
});

it('allows named engine orders', async () => {
  expect(await violations('creatureOrders.inspect(command, creature); command(orderCodes.cancel);', 'mts')).toEqual([]);
});

it('requires large files and functions to be split', async () => {
  const statements = 'total += 1;\n'.repeat(301);

  expect(await violations(`let total = 0;\n${statements}`)).toContain('max-lines');
  expect(await violations(`function addTurns(total) {\n${'total += 1;\n'.repeat(81)}\nreturn total;\n}`))
    .toContain('max-lines-per-function');
});

it.each([
  ['type Payload = any;', 'ts'],
  ['type Payload = Promise<any>;', 'mts'],
  ['const creature = payload as Creature;', 'cts'],
  ['const creature = <Creature>payload;', 'ts'],
  ['const creature = payload as unknown as Creature;', 'mts', 2],
  ['const creature = {name: "Adibou"} as const;', 'ts'],
  ['const creature = lookupCreature()!;', 'mts'],
  ['const panel = (<section />) as JSXElement;', 'tsx'],
  ['const {id} = hero;', 'ts'],
])('rejects unauthorized syntax in %s (%s)', async (source, extension, count = 1) => {
  expect(await violations(source, extension)).toEqual(Array(count).fill('no-restricted-syntax'));
});

it('allows typed values, validation of unknown and satisfies', async () => {
  const source = `
    type Creature = {name: string};
    function parseCreature(payload: unknown): Creature | undefined {
      if (typeof payload !== "object" || payload === null ||
          !("name" in payload) || typeof payload.name !== "string") return undefined;
      return {name: payload.name};
    }
    const creature: Creature = {name: "Adibou"};
    const upgrade = {name: "Adibou royal"} satisfies Creature;
  `;

  expect(await violations(source, 'ts')).toEqual([]);
});

it.each([
  ['import { useEffect } from "react";', 'mjs'],
  ['import { useEffect as sync } from "react"; sync(callback);', 'tsx'],
  ['import { "useEffect" as sync } from "react";', 'mjs'],
  ['export { useEffect as sync } from "react";', 'mts'],
  ['React.useEffect(callback);', 'jsx'],
  ['const { useEffect: sync } = React;', 'cjs'],
  ['const { ["useEffect"]: sync } = React;', 'mjs'],
  ['React?.["useEffect"](callback);', 'ts'],
  ['const hookName = "use" + "Effect"; React[hookName](callback);', 'mjs'],
  ['React[`useEffect`](callback);', 'mts'],
])('rejects useEffect syntax in %s (%s)', async (source, extension) => {
  expect(await violations(source, extension)).toEqual(['goonk/no-use-effect']);
});

it('allows derived state, subscriptions and display text about effects', async () => {
  expect(await violations(`
    import { useState, useSyncExternalStore } from 'react';
    const [active] = useState(false);
    const snapshot = useSyncExternalStore(subscribe, getSnapshot);
    const message = 'useEffect';
  `)).toEqual([]);
});

it.each([
  ['const panel = <Box hidden />;', 'jsx'],
  ['const panel = <Box hidden={!active} />;', 'tsx'],
  ['const panel = <Box sx={{display: "none"}} />;', 'jsx'],
  ['const panel = <Box sx={{display: {xs: "none"}}} />;', 'jsx'],
  ['const panel = <Box sx={{"& .content": {contentVisibility: "hidden"}}} />;', 'tsx'],
  ['const panel = <Box style={{visibility: "hidden"}} />;', 'tsx'],
  ['const style = {display: "none"}; const panel = <Box sx={style} />;', 'tsx'],
  ['const style = {visibility: "hidden"}; const panel = <Box sx={{...style}} />;', 'tsx'],
  ['const panel = <Box sx={{display: active ? "grid" : "none"}} />;', 'tsx'],
  ['const props = {hidden: true}; const panel = <Box {...props} />;', 'tsx'],
  ['const panel = <Box {...{sx: {"& .child": {display: "none"}}}} />;', 'tsx'],
])('rejects React masking syntax in %s (%s)', async (source, extension) => {
  expect(await violations(source, extension)).toEqual(['goonk/no-hidden-react-ui']);
});

it('allows conditional rendering and decorative content hidden from assistive technology', async () => {
  expect(await violations(`
    const panel = active && <Box sx={{display: "grid"}}><Icon aria-hidden="true" /></Box>;
    const label = <Box hidden={false} />;
    const layout = {sx: {display: {xs: "grid", md: "flex"}}, hidden: false};
    const group = <Box {...layout} />;
    const visible = <Box sx={{display: true ? "block" : "none"}} />;
  `, 'tsx')).toEqual([]);
});

it('permits a native file-picker input to remain attached to its visible import control', async () => {
  expect(await violations('const picker = <Input type="file" sx={{display: "none"}} />;', 'jsx')).toEqual([]);
  expect(await violations('const field = <Input type="text" sx={{display: "none"}} />;', 'jsx'))
    .toEqual(['goonk/no-hidden-react-ui']);
});

it('requires native owners to remove inactive elements at the source', async () => {
  expect(await violations('panel.hidden = inactive;')).toEqual(['goonk/no-hidden-native-ui']);
  expect(await violations('panel.remove();')).toEqual([]);
});

it.each([
  ['setTimeout(callback, 20);', 'js'],
  ['window.setTimeout(callback, 20);', 'mjs'],
  ['globalThis?.["setTimeout"](callback, 20);', 'ts'],
  ['const schedule = setTimeout; schedule(callback, 20);', 'tsx'],
  ['const {setTimeout: schedule} = globalThis;', 'jsx'],
  ['const timerKey = "set" + "Timeout"; window[timerKey](callback, 20);', 'mts'],
  ['import {setTimeout as delay} from "node:timers/promises";', 'mjs'],
  ['export {setTimeout} from "node:timers";', 'mjs'],
  ['const {setTimeout: delay} = require("node:timers");', 'cjs'],
])('rejects setTimeout syntax in %s (%s)', async (source, extension) => {
  expect(await violations(source, extension)).toEqual(['goonk/no-set-timeout']);
});

it('allows event handlers, abort signals and explanatory text about timers', async () => {
  await expect(violations(`
    const text = 'setTimeout';
    const cancellation = AbortSignal.timeout(1000);
    response.addEventListener('loadend', handler, {once: true});
  `)).resolves.toEqual([]);
});

it.each([
  'await page.waitForTimeout(500);',
  'await page["wait" + "ForTimeout"](500);',
  'const {waitForTimeout: pause} = page; await pause(500);',
  'await new Promise(resolve => setTimeout(resolve, 100));',
  'import {setTimeout as sleep} from "node:timers/promises";',
  'await wait(100);',
  'const duration = 200; await sleep(duration);',
  'await helper["delay"](100);',
])('rejects fixed waits in test code: %s', async (source) => {
  for (const filePath of ['tests/probe.mjs', 'work/browser-tests/probe.ts']) {
    const [report] = await eslint.lintText(source, {filePath});

    expect(report.messages.map(message => message.ruleId)).toEqual(['goonk/no-fixed-test-wait']);
  }
});

it('allows observable readiness, asynchronous completion and bounded deadlines', async () => {
  const source = `
    await button.click();
    await page.waitForFunction(() => ready, null, {timeout: 5000});
    await wait(() => ready);
    await locator.waitFor({state: 'visible', timeout: 5000});
    await page.waitForResponse(response => response.ok());
    await expect(locator).toBeVisible();
    await vi.advanceTimersByTimeAsync(500);
    const deadline = AbortSignal.timeout(1000);
  `;

  for (const filePath of ['tests/probe.mjs', 'work/browser-tests/probe.ts']) {
    const wrapped = filePath.startsWith('work/') ? `test('checks readiness', async () => {${source}});` : source;
    const [report] = await eslint.lintText(wrapped, {filePath});

    expect(report.messages).toEqual([]);
  }
});

it.each([
  ['await page.evaluate(() => document.body.click());', 'goonk/no-browser-test-bypass'],
  ['await page["eval" + "uate"](() => 1);', 'goonk/no-browser-test-bypass'],
  ['const {evaluate: run} = locator; await run(callback);', 'goonk/no-browser-test-bypass'],
  ['await locator.evaluateHandle(callback);', 'goonk/no-browser-test-bypass'],
  ['await page.getByRole("button").click({force: true});', 'playwright/no-force-option'],
  ['await page.locator(".btn").click();', 'playwright/no-raw-locators'],
  ['await page.goto(url, {waitUntil: "networkidle"});', 'playwright/no-networkidle'],
  ['page.getByRole("button").click();', 'goonk/no-unawaited-browser-action'],
])('rejects browser interaction bypass %s', async (source, rule) => {
  const [report] = await eslint.lintText(source, {filePath: 'work/browser-tests/probe.mjs'});

  expect(report.messages.map(message => message.ruleId)).toContain(rule);
});

it.each([
  ['document.querySelector("button");', 'goonk/no-dom-test-bypass'],
  ['document["query" + "SelectorAll"]("button");', 'goonk/no-dom-test-bypass'],
  ['button.dispatchEvent(new Event("click"));', 'goonk/no-dom-test-bypass'],
  ['import {screen, fireEvent} from "@testing-library/react"; fireEvent.click(screen.getByRole("button"));', 'testing-library/prefer-user-event'],
  ['import {screen} from "@testing-library/react"; screen.findByRole("button");', 'testing-library/await-async-queries'],
  ['import {screen, waitFor} from "@testing-library/react"; await waitFor(()=>screen.getByRole("button"));', 'testing-library/prefer-find-by'],
  ['import {screen, waitFor, fireEvent} from "@testing-library/react"; await waitFor(()=>fireEvent.click(screen.getByRole("button")));', 'testing-library/no-wait-for-side-effects'],
])('rejects Testing Library anti-pattern %s', async (source, rule) => {
  const [report] = await eslint.lintText(source, {filePath: 'tests/quality/probe.dom.test.mjs'});

  expect(report.messages.map(message => message.ruleId)).toContain(rule);
});

it('allows user-facing actions and retried assertions in browser and component tests', async () => {
  const samples = [
    ['work/browser-tests/probe.mjs', 'test("checks user action", async () => {await page.getByRole("button", {name: "Save"}).click(); await expect(page.getByRole("status")).toBeVisible();});'],
    ['tests/quality/probe.dom.test.mjs', 'import {render, screen} from "@testing-library/react"; import userEvent from "@testing-library/user-event"; const user = userEvent.setup(); render(component); await user.click(screen.getByRole("button", {name: "Save"})); expect(await screen.findByRole("status")).toBeVisible();'],
  ];

  for (const [filePath, source] of samples) {
    const [report] = await eslint.lintText(source, {filePath});

    expect(report.messages).toEqual([]);
  }
});

const typedViolations = async source => {
  vi.stubEnv('TSESTREE_SINGLE_RUN', 'false');

  const [report] = await eslint.lintText(source, {filePath: 'src/browser/native-dialog.mts'});

  return report.messages.map(message => message.ruleId);
};

it('stops an untyped library value from spreading through browser sources', async () => {
  expect(await typedViolations('const state = JSON.parse("{}"); export const size: number = state.size;'))
    .toEqual(['assignment', 'assignment', 'member-access'].map(name => `@typescript-eslint/no-unsafe-${name}`));
  expect(await typedViolations('const state: unknown = JSON.parse("{}"); export const ready = state !== null;')).toEqual([]);
});

it('rejects type check exemptions in browser sources', async () => {
  for (const directive of ['ts-ignore', 'ts-expect-error: later', 'ts-nocheck'])
    expect(await typedViolations(`// @${directive}\nexport const size = 2;`)).toEqual(['@typescript-eslint/ban-ts-comment']);

  expect(await typedViolations('declare module "*.mjs" { export const size: number }')).toEqual(['no-restricted-syntax']);
});
