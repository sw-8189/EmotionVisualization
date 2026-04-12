import { useEffect, useMemo, useState } from 'react'
import bgImage from '../asset/image/底图.png'
import { SCENE_MAP, EMOTION_MAP } from '../constants/poemAnalysisMaps'
import type { SceneLabel, EmotionLabel, TrajectoryType } from '../constants/poemAnalysisMaps'
import { usePlayerStore } from '../store/playerStore'
import { transformApiResultToDynamicPoem } from '../utils/transformPoemAnalysis'

interface ApiLineResult {
  line_index: number
  text: string
  scene_label: SceneLabel
  emotion_label: EmotionLabel
  keywords: string[]
  reason: string
  needs_review: boolean
}

interface ApiResult {
  title: string
  author: string
  lines: ApiLineResult[]
  trajectory_type?: TrajectoryType
  overall_summary?: string
}

function getScenePillStyle(label: SceneLabel): { className: string; dot: string } {
  switch (label) {
    case '纯实景':
      return { className: 'bg-[#f3eee6] text-[#5d4c3e] border-[#dacbb9]', dot: '#8a6246' }
    case '实景主导':
      return { className: 'bg-[#e9eeea] text-[#46574d] border-[#c9d2c7]', dot: '#5f705f' }
    case '虚实交织':
      return { className: 'bg-[#f1ecf6] text-[#5d5075] border-[#d7cde4]', dot: '#786594' }
    case '联想主导':
      return { className: 'bg-[#f7eee2] text-[#75523a] border-[#e2ccb0]', dot: '#9b6a43' }
    case '纯主观':
      return { className: 'bg-[#f5e8e4] text-[#74493f] border-[#dfc4bc]', dot: '#9b5e4a' }
    default:
      return { className: 'bg-[#f3eee7] text-[#5e5249] border-[#d9cec1]', dot: '#8d7a67' }
  }
}

function getEmotionPillStyle(label: EmotionLabel): { className: string; dot: string } {
  switch (label) {
    case '极低沉':
      return { className: 'bg-[#eceff3] text-[#404d63] border-[#d0d8e1]', dot: '#56657d' }
    case '低沉':
      return { className: 'bg-[#eceff3] text-[#404d63] border-[#d0d8e1]', dot: '#5d7086' }
    case '沉静/克制':
      return { className: 'bg-[#eef2ea] text-[#485645] border-[#cfd7c8]', dot: '#68755d' }
    case '平稳/过渡':
      return { className: 'bg-[#edf3e9] text-[#4f6147] border-[#cedac8]', dot: '#6a7d5e' }
    case '回升/坚定':
      return { className: 'bg-[#edf1f7] text-[#4b5972] border-[#d2dae8]', dot: '#697897' }
    case '昂扬':
      return { className: 'bg-[#f7ece0] text-[#7a5640] border-[#e1c8ad]', dot: '#b07a52' }
    case '顶峰':
      return { className: 'bg-[#f5e7e2] text-[#7a4d45] border-[#dfc1b8]', dot: '#a46252' }
    default:
      return { className: 'bg-[#f3eee7] text-[#5e5249] border-[#d9cec1]', dot: '#8d7a67' }
  }
}

function Pill({
  label,
  kind,
}: {
  label: string
  kind: 'scene' | 'emotion'
}) {
  const style =
    kind === 'scene'
      ? getScenePillStyle(label as SceneLabel)
      : getEmotionPillStyle(label as EmotionLabel)
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[13px] md:text-[14px] leading-none shadow-[0_8px_18px_rgba(42,31,23,0.08)] ${style.className}`}
    >
      <span className="inline-block w-2 h-2 rounded-full" style={{ background: style.dot }} />
      <span className="font-semibold tracking-[0.01em]">{label}</span>
    </span>
  )
}

const PROMPT_TEMPLATE = `【角色】
你是一名古诗教学辅助分析器。请对输入古诗逐句标注，用于教学可视化。

【标签体系】
场景标签(scene_label)只能从以下5项中选择：
- 纯实景
- 实景主导
- 虚实交织
- 联想主导
- 纯主观

情绪标签(emotion_label)只能从以下7项中选择：
- 极低沉
- 低沉
- 沉静/克制
- 平稳/过渡
- 回升/坚定
- 昂扬
- 顶峰

轨迹类型(trajectory_type)只能从以下5项中选择：
- 回环型
- 上扬型
- 下沉型
- 平稳型
- 波动型

【输出要求】
1. 只输出 JSON，不输出其他内容
2. 字段必须包含: title, author, lines, trajectory_type, overall_summary
3. lines 长度为 4，每项必须包含:
line_index,text,scene_label,emotion_label,keywords,reason,needs_review
4. keywords 数量为 1~3，reason 不超过 30 字`

function splitPoemLines(text: string): string[] {
  return text
    .split(/[，。！？；\n]/g)
    .map(s => s.trim())
    .filter(Boolean)
}

function extractJson(content: string): string {
  const first = content.indexOf('{')
  const last = content.lastIndexOf('}')
  if (first === -1 || last === -1 || last <= first) {
    throw new Error('模型返回中未找到有效 JSON。')
  }
  return content.slice(first, last + 1)
}

function classifyTrajectory(values: number[]): TrajectoryType {
  if (values.length < 4) return '平稳型'
  const diff = values.slice(1).map((v, i) => v - values[i])
  const max = Math.max(...values)
  const min = Math.min(...values)
  const amp = max - min
  const startEndGap = Math.abs(values[0] - values[values.length - 1])
  const allUp = diff.every(d => d >= 0.05)
  const allDown = diff.every(d => d <= -0.05)
  const smallChange = diff.every(d => Math.abs(d) < 0.12) && amp <= 0.2
  if (allUp) return '上扬型'
  if (allDown) return '下沉型'
  if (smallChange) return '平稳型'
  if (startEndGap < 0.12 && amp >= 0.2) return '回环型'
  return '波动型'
}

function validateApiResult(raw: ApiResult, expectedLines: string[]): ApiResult {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.lines)) {
    throw new Error('模型返回格式非法。')
  }
  if (raw.lines.length !== 4 || expectedLines.length !== 4) {
    throw new Error('当前版本仅支持四句短诗。')
  }

  const lines = raw.lines.map((line, i) => {
    if (!line) throw new Error(`第 ${i + 1} 句缺失。`)
    if (!(line.scene_label in SCENE_MAP)) throw new Error(`第 ${i + 1} 句 scene_label 非法。`)
    if (!(line.emotion_label in EMOTION_MAP)) throw new Error(`第 ${i + 1} 句 emotion_label 非法。`)
    return {
      ...line,
      text: expectedLines[i] ?? line.text ?? '',
      needs_review: Boolean(line.needs_review),
      keywords: Array.isArray(line.keywords) ? line.keywords.slice(0, 3) : [],
      reason: typeof line.reason === 'string' ? line.reason : '',
    }
  })

  const yValues = lines.map(l => EMOTION_MAP[l.emotion_label])
  const localType = classifyTrajectory(yValues)
  return {
    ...raw,
    lines,
    trajectory_type:
      raw.trajectory_type && ['回环型', '上扬型', '下沉型', '平稳型', '波动型'].includes(raw.trajectory_type)
        ? raw.trajectory_type
        : localType,
    overall_summary: raw.overall_summary || '分析完成，可结合画布与老师讲解进一步校准。',
  }
}

export function PoemAnalysisWorkbench() {
  const appId = import.meta.env.VITE_DASHSCOPE_APP_ID ?? '2506340'
  const model = import.meta.env.VITE_DASHSCOPE_MODEL ?? 'qwen-plus'
  const proxyUrl = import.meta.env.VITE_AI_PROXY_URL ?? ''
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [text, setText] = useState('')
  const [result, setResult] = useState<ApiResult | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [expanded, setExpanded] = useState<number | null>(null)
  const [activeLine, setActiveLine] = useState<number>(1)
  const loadPoemAndPlay = usePlayerStore(s => s.loadPoemAndPlay)
  const clearPoem = usePlayerStore(s => s.clearPoem)

  function getValidProxyUrl(raw: string): string | null {
    const value = raw.trim()
    if (!value) return null
    try {
      const parsed = new URL(value)
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return null
      }
      return parsed.toString()
    } catch {
      return null
    }
  }

  function clearAll() {
    setTitle('')
    setAuthor('')
    setText('')
    setResult(null)
    setError('')
    setExpanded(null)
    setActiveLine(1)
    clearPoem()
  }

  function loadMockData() {
    const mockPoem: import('../types/poem').PoemData = {
      id: 'mock-shitoucheng',
      title: '石头城',
      author: '刘禹锡',
      dynasty: '唐',
      lines: [
        {
          id: 'stc-1',
          text: '山围故国周遭在，',
          duration: 9,
          complex: { a: 9, b: 7.5 },
          studentSummary: '群山为诗人眼前所见之实景，立足当下，全为实景，无虚写。山河依旧的厚重感奠定全诗基调，情感沉稳庄重。',
          reasonScene: '群山为诗人眼前所见之实景，立足当下，全为实景，无虚写。',
          reasonEmotion: '山河依旧的厚重感奠定全诗基调，情感沉稳庄重。',
          emotionLabel: '回望',
          sceneLabel: '眼前实景',
          pointLabel: '轨迹起点',
          realTokens: ['山', '故国'],
          realLabel: '',
          realExplanation: '最右侧',
          imagTokens: ['周遭在'],
          imagLabel: '',
          imagExplanation: '靠近中间',
          synthesis: '',
          semanticSummary: '自然载体与历史投影交织，形成时空张力。',
          teachingNarration: '第一句"山围故国周遭在"，环绕旧都的群山是眼前实景，落在横轴最右侧；诗句带着厚重的历史感，情绪落在纵轴中上位置，这是轨迹的起点。',
        },
        {
          id: 'stc-2',
          text: '潮打空城寂寞回。',
          duration: 11,
          complex: { a: 5.5, b: 1 },
          studentSummary: '潮水拍岸是实景，但触发对六朝繁华消逝的联想，虚实结合，由实入虚，虚意初显。空城与往昔盛景对比，今昔落差引发极致落寞。',
          reasonScene: '潮水拍岸是实景，但触发对六朝繁华消逝的联想，虚实结合，由实入虚，虚意初显。',
          reasonEmotion: '空城与往昔盛景对比，今昔落差引发极致落寞。',
          emotionLabel: '沉落',
          sceneLabel: '虚实交织',
          pointLabel: '坠入低谷',
          realTokens: ['潮打', '空城'],
          realLabel: '',
          realExplanation: '向左移',
          imagTokens: ['寂寞回'],
          imagLabel: '',
          imagExplanation: '最底端',
          synthesis: '',
          semanticSummary: '历史对照下情绪急剧下沉，形成情感低谷。',
          teachingNarration: '第二句"潮打空城寂寞回"，潮水是眼前实景，可诗人由空城想到逝去的繁华，横轴随之左移；同时情绪骤然跌落，纵轴大幅向下，轨迹直接坠入低谷。',
        },
        {
          id: 'stc-3',
          text: '淮水东边旧时月，',
          duration: 10,
          complex: { a: 4.5, b: 6 },
          studentSummary: '"旧时月"将眼前实景月色与千年历史绑定，虚实结合中虚景主导，历史感浓重。从"空落"转为对兴衰的沉郁感慨。',
          reasonScene: '"旧时月"将眼前实景月色与千年历史绑定，虚实结合中虚景主导，历史感浓重。',
          reasonEmotion: '从"空落"转为对兴衰的沉郁感慨。',
          emotionLabel: '回升',
          sceneLabel: '历史回忆',
          pointLabel: '缓缓升腾',
          realTokens: ['淮水', '月'],
          realLabel: '',
          realExplanation: '继续往左移',
          imagTokens: ['旧时'],
          imagLabel: '',
          imagExplanation: '向上回升',
          synthesis: '',
          semanticSummary: '自然恒常与人文记忆并置，情感开始回升。',
          teachingNarration: '第三句"淮水东边旧时月"，月亮是眼前实景，可"旧时月"藏着对六朝盛景的回忆，虚实各占一半，落在横轴中心；视线随诗人抬向天边，情绪从低谷缓缓升腾，纵轴向上抬升，轨迹走出一道向上的弧线。',
        },
        {
          id: 'stc-4',
          text: '夜深还过女墙来。',
          duration: 14,
          complex: { a: 8, b: 8 },
          studentSummary: '月光越墙为眼前实景，虚实结合中全为实写，呼应首句群山，形成闭环。以景结情，将感慨凝为画面，情绪落回沉重但余韵悠长。',
          reasonScene: '月光越墙为眼前实景，全为实写，呼应首句群山，形成闭环。',
          reasonEmotion: '以景结情，将感慨凝为画面，情绪落回沉重但余韵悠长。',
          emotionLabel: '回环',
          sceneLabel: '虚实交织',
          pointLabel: '回环收束',
          realTokens: ['女墙'],
          realLabel: '',
          realExplanation: '回到最右侧',
          imagTokens: ['夜深', '还过'],
          imagLabel: '',
          imagExplanation: '接近起点',
          synthesis: '',
          semanticSummary: '历史循环感主导，轨迹形成回环。',
          teachingNarration: '第四句"夜深还过女墙来"，月光越墙是眼前实景，可诗人看着不变的山水、成空的繁华，情绪落回开篇的沉重，纵轴回到与起点几乎齐平的位置。',
        },
      ],
      product: { a: 0, b: 0 },
      productFormula: '',
      productNarration: '',
      productConclusion: '刘禹锡的回环轨迹，是藏着家国牵挂的历史目光，以史为鉴，向内收敛。',
    }

    // Populate analysis panel — bypass validateApiResult so project-2 labels display as-is
    const mockResult: ApiResult = {
      title: '石头城',
      author: '刘禹锡',
      trajectory_type: '回环型',
      overall_summary: mockPoem.productConclusion,
      lines: mockPoem.lines.map((l, i) => ({
        line_index: i + 1,
        text: l.text,
        scene_label: l.sceneLabel as import('../constants/poemAnalysisMaps').SceneLabel,
        emotion_label: l.emotionLabel as import('../constants/poemAnalysisMaps').EmotionLabel,
        keywords: l.realTokens,
        reason: l.studentSummary,
        needs_review: false,
      })),
    }
    setTitle(mockResult.title)
    setAuthor(mockResult.author)
    setText(mockResult.lines.map(l => l.text).join('\n'))
    setResult(mockResult)
    setExpanded(1)
    setActiveLine(1)
    loadPoemAndPlay(mockPoem, {
      trajectoryType: '回环型',
      overallSummary: mockPoem.productConclusion,
      raw: mockResult,
    })
  }

  const trajectoryHint = useMemo(() => {
    if (!result) return null
    const values = result.lines.map(l => EMOTION_MAP[l.emotion_label])
    const type = result.trajectory_type ?? classifyTrajectory(values)
    return { type, amp: Math.max(...values) - Math.min(...values) }
  }, [result])

  async function analyzePoem() {
    setError('')
    setResult(null)
    setExpanded(null)
    setActiveLine(1)

    const lines = splitPoemLines(text)
    if (!title.trim() || !author.trim()) {
      setError('请先完整填写标题和作者。')
      return
    }
    if (lines.length !== 4) {
      setError('当前版本优先支持四句诗，请输入4句内容。')
      return
    }
    const validProxyUrl = getValidProxyUrl(proxyUrl)
    if (!validProxyUrl) {
      setError('中转接口地址无效。请将 VITE_AI_PROXY_URL 设置为 Worker 的 https 地址（不要填写 API Key）。')
      return
    }

    const userPrompt = `标题：${title}
作者：${author}
应用ID：${appId}
全文：
${text}`
    const payload = {
      model,
      temperature: 0.2,
      messages: [
        { role: 'system', content: PROMPT_TEMPLATE },
        { role: 'user', content: userPrompt },
      ],
    }

    setLoading(true)
    try {
      const tryOnce = async (appendFix?: string) => {
        const resp = await fetch(validProxyUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            appId: appId.trim(),
            request: appendFix
              ? { ...payload, messages: [...payload.messages, { role: 'user', content: appendFix }] }
              : payload,
          }),
        })
        if (!resp.ok) {
          const msg = await resp.text()
          throw new Error(`接口调用失败(${resp.status})：${msg || '未知错误'}`)
        }
        const data = await resp.json()
        const content: string = data?.choices?.[0]?.message?.content ?? ''
        const json = extractJson(content)
        const parsed = JSON.parse(json) as ApiResult
        return validateApiResult(parsed, lines)
      }

      let parsed: ApiResult
      try {
        parsed = await tryOnce()
      } catch {
        parsed = await tryOnce('你的输出包含非法标签或字段缺失，请严格按枚举与JSON结构重新输出。')
      }
      setResult(parsed)
      setExpanded(1)
      setActiveLine(1)

      // 驱动播放器：将 AI 结果转换为 PoemData 并自动开始播放
      const dynamicPoem = transformApiResultToDynamicPoem(parsed)
      loadPoemAndPlay(dynamicPoem, {
        trajectoryType: parsed.trajectory_type,
        overallSummary: parsed.overall_summary,
        raw: parsed as import('../types/poemAnalysis').ApiResult,
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : '请求失败，请稍后重试。')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section
      className="analysis-workbench relative min-h-screen w-full p-4 md:p-8"
      style={{
        backgroundImage: `linear-gradient(115deg, rgba(18,17,15,0.44), rgba(58,45,31,0.18) 38%, rgba(245,239,229,0.12) 100%), url(${bgImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,248,239,0.12),rgba(255,248,239,0)_22%,rgba(18,17,15,0.06)_100%)]" />
        <div className="absolute inset-x-0 top-0 h-24 bg-[linear-gradient(180deg,rgba(255,248,239,0.14),rgba(255,248,239,0))]" />
      </div>

      <div className="relative mx-auto max-w-[1460px]">
        <div className="workbench-hero mist-panel mb-4 md:p-8 p-6 md:mb-6 transition-transform duration-300 hover:-translate-y-[1px]">
          <h2 className="poem-display text-[28px] md:text-[38px] leading-[1.28] text-[var(--ink-main)] font-semibold tracking-[0.04em]">
            古诗情绪轨迹 AI 分析工作台
          </h2>
          <p className="text-[15px] md:text-[17px] leading-8 text-[var(--ink-soft)] mt-4 max-w-[1100px]">
            本平台生成的分析为AI辅助参考，输入四句古诗，调用阿里百炼模型进行结构化标注。旨在帮助同学们打开思路、启发讨论，不代表唯一正确答案。欢迎你和老师一起探讨、修正。
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[1fr_1.25fr] gap-4 md:gap-6">
          <div className="workbench-card workbench-input-panel mist-panel p-6 md:p-8 transition-all duration-300 hover:-translate-y-[1px] hover:shadow-[0_22px_54px_rgba(42,31,23,0.18)]">
            <div className="flex items-center justify-between gap-3">
              <div className="workbench-section-title text-[18px] md:text-[20px] text-[#25413c] font-semibold">输入诗歌信息</div>
              <div className="flex items-center gap-2">
                <div className="meta-pill text-[12px] md:text-[13px] text-[var(--ink-soft)] bg-[rgba(255,250,244,0.7)] border border-[rgba(136,109,82,0.18)] rounded-full px-3 py-1">
                  四句短诗 · 结构化标注
                </div>
                <button
                  type="button"
                  onClick={clearAll}
                  className="utility-action text-[12px] md:text-[13px] rounded-full px-3 py-1 border border-[rgba(149,108,87,0.24)] bg-[rgba(248,240,233,0.82)] text-[#7a5844] hover:bg-[rgba(244,233,223,0.96)] hover:text-[#5a4030] transition-colors"
                >
                  清空数据
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="field-label text-[16px] md:text-[17px] text-[#2d4742]">
                标题
                <input
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="请输入诗歌标题"
                  className="field-shell mt-2 w-full rounded-[10px] px-4 py-3 text-[16px] md:text-[17px] text-[var(--ink-main)] outline-none transition-all duration-200 focus:ring-2 focus:ring-[rgba(138,98,70,0.28)] focus:shadow-[0_14px_30px_rgba(42,31,23,0.12)]"
                />
              </label>
              <label className="field-label text-[16px] md:text-[17px] text-[#2d4742]">
                作者
                <input
                  value={author}
                  onChange={e => setAuthor(e.target.value)}
                  placeholder="请输入作者姓名"
                  className="field-shell mt-2 w-full rounded-[10px] px-4 py-3 text-[16px] md:text-[17px] text-[var(--ink-main)] outline-none transition-all duration-200 focus:ring-2 focus:ring-[rgba(138,98,70,0.28)] focus:shadow-[0_14px_30px_rgba(42,31,23,0.12)]"
                />
              </label>
            </div>

            <label className="field-label block mt-5 text-[16px] md:text-[17px] text-[#2d4742]">
              全文（仅支持四句）
              <textarea
                value={text}
                onChange={e => setText(e.target.value)}
                rows={9}
                placeholder="请输入四句古诗，支持逗号、句号或换行分隔。"
                className="field-shell mt-2 w-full rounded-[10px] px-4 py-3.5 text-[16px] md:text-[17px] leading-8 text-[var(--ink-main)] outline-none transition-all duration-200 focus:ring-2 focus:ring-[rgba(138,98,70,0.28)] focus:shadow-[0_14px_30px_rgba(42,31,23,0.12)]"
              />
            </label>

            <div className="mt-6 flex items-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={analyzePoem}
                disabled={loading}
                className="primary-action poem-display rounded-[10px] bg-[#7f5b42] text-[#fff8f1] text-[18px] md:text-[20px] tracking-[0.08em] px-7 py-3.5 hover:bg-[#6e4e38] disabled:opacity-60 shadow-[0_18px_36px_rgba(54,38,28,0.22)] transition-all duration-200 hover:-translate-y-[1px] active:translate-y-0"
              >
                {loading ? '分析中...' : '开始分析'}
              </button>
              <button
                type="button"
                onClick={loadMockData}
                disabled={loading}
                className="secondary-action rounded-[10px] border border-[rgba(136,109,82,0.2)] bg-[rgba(255,250,244,0.82)] text-[#6e5747] text-[15px] md:text-[17px] tracking-[0.02em] px-5 py-3.5 hover:bg-[rgba(246,238,229,0.96)] disabled:opacity-60 shadow-[0_10px_22px_rgba(42,31,23,0.1)] transition-all duration-200 hover:-translate-y-[1px] active:translate-y-0"
              >
                ✦ 加载示例数据
              </button>
            </div>

            {error && <div className="feedback-error mt-4 rounded-[10px] bg-[#f7ebe7] border border-[#e2c8bd] text-[#8b5646] px-4 py-3 text-[14px]">{error}</div>}
          </div>

          <div className="workbench-card workbench-result-panel mist-panel p-6 md:p-8 transition-all duration-300 hover:-translate-y-[1px] hover:shadow-[0_22px_54px_rgba(42,31,23,0.18)]">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="workbench-section-title text-[20px] md:text-[22px] text-[#23413b] font-semibold">格式化分析结果</div>
              <div className="flex items-center gap-2">
                {trajectoryHint && (
                  <div className="meta-pill trajectory-pill text-[12px] md:text-[13px] text-[var(--ink-soft)] bg-[rgba(255,250,244,0.7)] border border-[rgba(136,109,82,0.18)] rounded-full px-3 py-1">
                    走势：{trajectoryHint.type}
                  </div>
                )}
              </div>
            </div>

            {result ? (
              <div className="space-y-4 fade-in">
                <div className="summary-sheet parchment-panel p-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-[18px] md:text-[20px] text-[#1f3b36] font-semibold">{result.title}</div>
                    <div className="text-[14px] md:text-[15px] text-[#5c7a73]">· {result.author}</div>
                    <span className="summary-badge ml-auto text-[13px] md:text-[14px] text-[#6d5846] bg-[rgba(255,248,240,0.88)] border border-[rgba(136,109,82,0.16)] rounded-full px-3 py-1.5">
                      轨迹类型：{result.trajectory_type}
                    </span>
                  </div>
                  <div className="text-[15px] md:text-[16px] leading-7 text-[#45635d] mt-3">
                    {result.overall_summary}
                  </div>
                </div>

                <div className="result-section-title text-[16px] md:text-[17px] text-[#274640] font-semibold">逐句结构化标注</div>
                <div className="grid grid-cols-1 gap-3">
                  {result.lines.map(line => {
                    const isOpen = expanded === line.line_index
                    const isActive = activeLine === line.line_index
                    return (
                      <button
                        key={line.line_index}
                        type="button"
                        onMouseEnter={() => setActiveLine(line.line_index)}
                        onFocus={() => setActiveLine(line.line_index)}
                        onClick={() => {
                          setExpanded(prev => (prev === line.line_index ? null : line.line_index))
                          setActiveLine(line.line_index)
                        }}
                        className={`analysis-line-card text-left rounded-[10px] border border-[rgba(136,109,82,0.18)] bg-[linear-gradient(180deg,rgba(251,247,239,0.92),rgba(245,237,227,0.82))] px-5 py-4 shadow-[0_14px_30px_rgba(42,31,23,0.10)] transition-all duration-300 hover:-translate-y-[1px] hover:shadow-[0_18px_36px_rgba(42,31,23,0.14)] ${isOpen ? 'ring-2 ring-[rgba(138,98,70,0.24)]' : ''} ${isActive ? 'ring-2 ring-[rgba(116,96,74,0.28)] shadow-[0_18px_38px_rgba(72,52,37,0.18)]' : ''}`}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`analysis-index mt-0.5 h-8 w-8 rounded-[8px] border text-[#6b513d] flex items-center justify-center font-semibold transition-colors ${isActive ? 'bg-[#ede6dc] border-[#d9c4ad]' : 'bg-[#f5ede2] border-[#e2d3c0]'}`}>
                            {line.line_index}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-[16px] md:text-[17px] leading-7 text-[#1f3b36] font-medium">
                              {line.text}
                            </div>
                            <div className="flex flex-wrap items-center gap-2.5 mt-3">
                              <Pill kind="scene" label={line.scene_label} />
                              <Pill kind="emotion" label={line.emotion_label} />
                              {line.needs_review && (
                                <span className="inline-flex items-center rounded-full border border-[#e1c7bc] bg-[#f7ebe7] px-3 py-1.5 text-[14px] text-[#8b5646] font-semibold">
                                  建议复核
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="analysis-toggle text-[#5b7a73] text-[14px] md:text-[15px] mt-1">
                            {isOpen ? '收起' : '展开'}
                          </div>
                        </div>

                        <div
                          className={`grid grid-cols-1 md:grid-cols-2 gap-3 mt-4 overflow-hidden transition-all duration-200 ${isOpen ? 'max-h-[420px] opacity-100' : 'max-h-0 opacity-0'}`}
                        >
                          <div className="analysis-detail-card rounded-[10px] border border-[rgba(136,109,82,0.16)] bg-[rgba(255,249,243,0.84)] px-4 py-3">
                            <div className="text-[13px] text-[#5a776f]">关键词</div>
                            <div className="text-[16px] md:text-[17px] text-[#25413c] font-semibold mt-1">
                              {line.keywords.join('、') || '无'}
                            </div>
                          </div>
                          <div className="analysis-detail-card rounded-[10px] border border-[rgba(136,109,82,0.16)] bg-[rgba(255,249,243,0.84)] px-4 py-3">
                            <div className="text-[13px] text-[#5a776f]">判断理由</div>
                            <div className="text-[15px] md:text-[16px] text-[#25413c] leading-7 mt-1">
                              {line.reason || '未返回'}
                            </div>
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : (
              !loading && (
                <div className="empty-state rounded-[10px] border border-dashed border-[rgba(136,109,82,0.22)] bg-[rgba(255,249,243,0.6)] px-6 py-6 text-[15px] md:text-[16px] text-[var(--ink-soft)] leading-8">
                  点击“开始分析”后，这里会按结构化格式展示轨迹类型、总评、每句的场景标签与情绪标签（重点突出）、关键词与理由。
                </div>
              )
            )}

            {loading && (
              <div className="space-y-3">
                <div className="rounded-[10px] border border-[rgba(136,109,82,0.16)] bg-[rgba(255,249,243,0.6)] p-5 animate-pulse">
                  <div className="h-5 w-44 bg-[#e3d7c9] rounded" />
                  <div className="h-4 w-72 bg-[#e3d7c9] rounded mt-3" />
                  <div className="h-4 w-[85%] bg-[#e3d7c9] rounded mt-2" />
                </div>
                <div className="rounded-[10px] border border-[rgba(136,109,82,0.16)] bg-[rgba(255,249,243,0.6)] p-5 animate-pulse">
                  <div className="h-4 w-40 bg-[#e3d7c9] rounded" />
                  <div className="h-4 w-[92%] bg-[#e3d7c9] rounded mt-3" />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
