import {PNG} from 'pngjs';
import {isAntialiasingPixel, isWithinTolerance} from './visual/pixel-tolerance.mjs';

const channelTolerance = 8;
const highlight = 0xff3654ff;
const toleratedHighlight = 0xffb000ff;

export function compareStorybookPixels(expected, actual) {
  const reference = PNG.sync.read(expected);
  const current = PNG.sync.read(actual);
  if (reference.width !== current.width || reference.height !== current.height) {
    throw new Error('Compared screenshots have different dimensions.');
  }
  const diff = new PNG({width: reference.width, height: reference.height});
  const changed = [];
  let antialiasing = 0;
  for (let offset = 0; offset < diff.data.length; offset += 4) {
    const red = Math.abs(reference.data[offset] - current.data[offset]);
    const green = Math.abs(reference.data[offset + 1] - current.data[offset + 1]);
    const blue = Math.abs(reference.data[offset + 2] - current.data[offset + 2]);
    if (Math.max(red, green, blue) > channelTolerance || reference.data[offset + 3] !== current.data[offset + 3]) {
      const index = offset / 4;
      if (isAntialiasingPixel(reference, current, index)) {
        antialiasing += 1;
        diff.data.writeUInt32BE(toleratedHighlight, offset);
      } else {
        changed.push(index);
        diff.data.writeUInt32BE(highlight, offset);
      }
    } else {
      const shade = Math.round(32 + 0.35 * (
        0.2126 * reference.data[offset] + 0.7152 * reference.data[offset + 1] + 0.0722 * reference.data[offset + 2]
      ));
      diff.data.fill(shade, offset, offset + 3);
      diff.data[offset + 3] = 255;
    }
  }
  if (isWithinTolerance(reference.width, reference.height, changed)) {
    for (const index of changed) diff.data.writeUInt32BE(toleratedHighlight, index * 4);
    return {changedPixels: 0, toleratedPixels: antialiasing + changed.length, diff};
  }
  return {changedPixels: changed.length, toleratedPixels: antialiasing, diff};
}
