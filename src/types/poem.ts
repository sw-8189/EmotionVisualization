export interface ComplexNum {
  a: number
  b: number
}

export interface PoemLine {
  id: string
  text: string
  complex: ComplexNum
  /** 通俗一句话说明（讲给所有人听） */
  studentSummary: string
  /** 原因分析：景物虚实（对应横轴原因） */
  reasonScene?: string
  /** 原因分析：情绪（对应纵轴原因） */
  reasonEmotion?: string
  /** 情绪标签，如"回望""沉落""上扬" */
  emotionLabel: string
  /** 画面关键词，如"潮打空城" */
  sceneLabel: string
  /** 点位标签，如"第一句" */
  pointLabel: string
  /** 句中实词列表（用于高亮） */
  realTokens: string[]
  /** 实部取值标注，如 "a = 1" */
  realLabel: string
  /** 实词物象说明（2-3句） */
  realExplanation: string
  /** 句中虚词列表 */
  imagTokens: string[]
  /** 虚部取值标注 */
  imagLabel: string
  /** 虚词情感/意志说明 */
  imagExplanation: string
  /** 复数合成式，如 "Z₁ = 1 + 1i" */
  synthesis: string
  /** 本句语义一句话结论 */
  semanticSummary: string
  /** 教学解说词（讲解旁白） */
  teachingNarration: string
  /** 该句动画时长（秒），可选 */
  duration?: number
}

export interface PoemData {
  id: string
  title: string
  author: string
  dynasty: string
  lines: PoemLine[]
  /** Z3 × Z4 结果 */
  product: ComplexNum
  /** 乘积展开过程字符串 */
  productFormula: string
  /** 乘积诗意解读 */
  productNarration: string
  /** 乘积结论一句话 */
  productConclusion: string
}

/** 新的播放器模式：idle = 未加载诗歌，dynamic = 动态播放 */
export type PlayerMode = 'idle' | 'dynamic'

/** 已废弃，仅保留供静态数据文件使用 */
export type PoemMode = 'shitoucheng' | 'congjunxing' | 'compare'

export type SubStep = 'idle' | 'show' | 'real' | 'imag' | 'synth'
