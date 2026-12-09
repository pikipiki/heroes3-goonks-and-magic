import {PNG} from 'pngjs';

const channelTolerance = 8;
const highlight = 0xff3654ff;

export function compareStorybookPixels(expected, actual) {
  const reference = PNG.sync.read(expected);
  const current = PNG.sync.read(actual);
  if (reference.width !== current.width || reference.height !== current.height) {
    throw new Error('Compared screenshots have different dimensions.');
  }
  const diff = new PNG({width: reference.width, height: reference.height});
  let changedPixels = 0;
  for (let offset = 0; offset < diff.data.length; offset += 4) {
    const red = Math.abs(reference.data[offset] - current.data[offset]);
    const green = Math.abs(reference.data[offset + 1] - current.data[offset + 1]);
    const blue = Math.abs(reference.data[offset + 2] - current.data[offset + 2]);
    if (Math.max(red, green, blue) > channelTolerance || reference.data[offset + 3] !== current.data[offset + 3]) {
      changedPixels += 1;
      diff.data.writeUInt32BE(highlight, offset);
    } else {
      const shade = Math.round(32 + 0.35 * (
        0.2126 * reference.data[offset] + 0.7152 * reference.data[offset + 1] + 0.0722 * reference.data[offset + 2]
      ));
      diff.data.fill(shade, offset, offset + 3);
      diff.data[offset + 3] = 255;
    }
  }
  return {changedPixels, diff};
}
