export type BattleMarkMethods =
  | 'arc'
  | 'beginPath'
  | 'clip'
  | 'closePath'
  | 'ellipse'
  | 'fill'
  | 'fillRect'
  | 'lineTo'
  | 'moveTo'
  | 'rect'
  | 'restore'
  | 'rotate'
  | 'save'
  | 'setLineDash'
  | 'stroke'
  | 'translate'
export type BattleMarkContext = Pick<
  CanvasRenderingContext2D,
  BattleMarkMethods
> &
  Partial<
    Pick<
      CanvasRenderingContext2D,
      'fillStyle' | 'lineJoin' | 'lineWidth' | 'strokeStyle'
    >
  >
