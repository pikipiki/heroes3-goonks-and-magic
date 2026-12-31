export interface StartedProgram {
  readonly program: WebGLProgram
  readonly shaders: readonly WebGLShader[]
  readonly finished: GLenum | undefined
}
