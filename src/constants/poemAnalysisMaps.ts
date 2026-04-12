export type SceneLabel =
  | '纯实景'
  | '实景主导'
  | '虚实交织'
  | '联想主导'
  | '纯主观'

export type EmotionLabel =
  | '极低沉'
  | '低沉'
  | '沉静/克制'
  | '平稳/过渡'
  | '回升/坚定'
  | '昂扬'
  | '顶峰'

export type TrajectoryType = '回环型' | '上扬型' | '下沉型' | '平稳型' | '波动型'

// x 轴：实景—虚境（0~1，越大越偏实景）
export const SCENE_MAP: Record<SceneLabel, number> = {
  纯实景: 0.9,
  实景主导: 0.7,
  虚实交织: 0.5,
  联想主导: 0.3,
  纯主观: 0.1,
}

// y 轴：情绪高低（0~1，越大情绪越高昂）
export const EMOTION_MAP: Record<EmotionLabel, number> = {
  极低沉: 0.1,
  低沉: 0.25,
  '沉静/克制': 0.4,
  '平稳/过渡': 0.55,
  '回升/坚定': 0.7,
  昂扬: 0.85,
  顶峰: 1.0,
}
