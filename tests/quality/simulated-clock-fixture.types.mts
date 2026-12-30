export interface HeldConnectionLimit {
  duration: number
  due: number
  expire(): void
}
