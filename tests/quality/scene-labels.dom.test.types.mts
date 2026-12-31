import type {
  createSceneLabels,
  SceneLabelsOptions,
} from '../../web/scene-labels.mjs'

export type LabelFixture = Partial<SceneLabelsOptions> & {
  labels?: ReturnType<typeof createSceneLabels>
}
export interface SceneSetup {
  assign(
    scene: LabelFixture,
    options: SceneLabelsOptions,
  ): asserts scene is LabelFixture & SceneLabelsOptions
}
