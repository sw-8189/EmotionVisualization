import type { SceneLabel, EmotionLabel, TrajectoryType } from '../constants/poemAnalysisMaps'

export type { SceneLabel, EmotionLabel, TrajectoryType }

export interface ApiLineResult {
  line_index: number
  text: string
  scene_label: SceneLabel
  emotion_label: EmotionLabel
  keywords: string[]
  reason: string
  needs_review: boolean
}

export interface ApiResult {
  title: string
  author: string
  lines: ApiLineResult[]
  trajectory_type?: TrajectoryType
  overall_summary?: string
}
