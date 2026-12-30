import { expect, it } from 'vitest'

import { aimCamera } from '../../generated/web/relief/maths/camera.mjs'
import demo from './relief/demo-maths.json' with { type: 'json' }

it.each(demo.camera)(
  'aims like the demo at yaw $view.yaw, pitch $view.pitch and aspect $view.aspect',
  ({ view, frame }) => {
    const [across = 0, upward = 0, away = 0] = view.target
    const camera = aimCamera({ ...view, target: [across, upward, away] })

    for (const axis of [0, 1, 2]) {
      expect(camera.place[axis]).toBeCloseTo(frame.place[axis] ?? NaN, 6)
      expect(camera.right[axis]).toBeCloseTo(frame.right[axis] ?? NaN, 9)
      expect(camera.upward[axis]).toBeCloseTo(frame.upward[axis] ?? NaN, 9)
      expect(camera.forward[axis]).toBeCloseTo(frame.forward[axis] ?? NaN, 9)
    }

    expect(camera.lens.x).toBeCloseTo(frame.lens.x, 9)
    expect(camera.lens.y).toBeCloseTo(frame.lens.y, 9)
    expect(camera.shift.x).toBeCloseTo(frame.shift.x, 9)
    expect(camera.shift.y).toBeCloseTo(frame.shift.y, 9)
  },
)
