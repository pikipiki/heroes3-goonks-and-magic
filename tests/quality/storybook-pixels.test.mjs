import {PNG} from 'pngjs';
import {expect, test} from 'vitest';
import {compareStorybookPixels} from './storybook-pixels.mjs';

function image(pixels) {
  const picture = new PNG({width: pixels.length, height: 1});
  picture.data = Buffer.from(pixels.flat());
  return PNG.sync.write(picture);
}

test('ignores a one-level variation in the color channels of a pixel', () => {
  const reference = image([[90, 100, 110, 255]]);
  const actual = image([[91, 99, 111, 255]]);
  expect(compareStorybookPixels(reference, actual).changedPixels).toBe(0);
});

test('fails on visible color changes, changes in transparency, and image size changes', () => {
  const reference = image([[90, 100, 110, 255], [10, 20, 30, 255], [10, 20, 30, 255]]);
  const actual = image([[92, 100, 110, 255], [10, 20, 30, 254], [10, 20, 30, 255]]);
  const result = compareStorybookPixels(reference, actual);
  expect(result.changedPixels).toBe(2);
  expect([...result.diff.data.subarray(0, 8)]).toEqual([255, 54, 84, 255, 255, 54, 84, 255]);
  expect([...result.diff.data.subarray(8)]).toEqual([39, 39, 39, 255]);
  expect(() => compareStorybookPixels(reference, image([[90, 100, 110, 255]]))).toThrow('dimensions');
});
