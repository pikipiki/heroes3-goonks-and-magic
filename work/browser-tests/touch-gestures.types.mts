export interface GesturePoint {
  x: number
  y: number
}
export interface GestureBox extends GesturePoint {
  width: number
  height: number
}
export interface GestureBridge {
  settle(): Promise<unknown>
}
