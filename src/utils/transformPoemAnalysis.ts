import { SCENE_MAP, EMOTION_MAP } from '../constants/poemAnalysisMaps'
import type { SceneLabel, EmotionLabel } from '../constants/poemAnalysisMaps'
import type { ApiResult } from '../types/poemAnalysis'
import type { PoemData } from '../types/poem'

function toComplex(scene: SceneLabel, emotion: EmotionLabel) {
  // 坐标系：第一象限，x∈[0,12] y∈[0,10]
  // SCENE_MAP(0.1~0.9) × 10 → 1~9  fits x range
  // EMOTION_MAP(0.1~1.0) × 10 → 1~10 fits y range
  return {
    a: SCENE_MAP[scene] * 10,
    b: EMOTION_MAP[emotion] * 10,
  }
}

function estimateDuration(reason: string): number {
  const base = 8
  const extra = Math.min(4, Math.ceil(reason.length / 10))
  return base + extra // 8~12 秒
}

export function transformApiResultToDynamicPoem(api: ApiResult): PoemData {
  return {
    id: `dynamic-${Date.now()}`,
    title: api.title,
    author: api.author,
    dynasty: '',
    lines: api.lines.map((line, index) => {
      const complex = toComplex(line.scene_label, line.emotion_label)
      return {
        id: `line-${index + 1}`,
        text: line.text,
        duration: estimateDuration(line.reason),
        complex,
        studentSummary: line.reason,
        reasonScene: `场景标签：${line.scene_label}`,
        reasonEmotion: `情绪标签：${line.emotion_label}`,
        emotionLabel: line.emotion_label,
        sceneLabel: line.scene_label,
        pointLabel: `第${index + 1}句`,
        realTokens: line.keywords ?? [],
        realLabel: `a = ${complex.a.toFixed(2)}`,
        realExplanation: `场景：${line.scene_label}（x = ${complex.a.toFixed(2)}）`,
        imagTokens: [],
        imagLabel: `b = ${complex.b.toFixed(2)}`,
        imagExplanation: `情绪：${line.emotion_label}（y = ${complex.b.toFixed(2)}）`,
        synthesis: `Z${index + 1} = (${complex.a.toFixed(2)}, ${complex.b.toFixed(2)})`,
        semanticSummary: line.reason,
        teachingNarration: `第${index + 1}句：${line.text}。场景为${line.scene_label}，情绪为${line.emotion_label}。${line.reason}`,
      }
    }),
    product: { a: 0, b: 0 },
    productFormula: '',
    productNarration: '',
    productConclusion: api.overall_summary ?? '',
  }
}
