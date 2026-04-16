import { useEffect, useMemo, useState } from 'react'
import bgImage from '../asset/image/底图.png'
import { SCENE_MAP, EMOTION_MAP } from '../constants/poemAnalysisMaps'
import type { SceneLabel, EmotionLabel, TrajectoryType } from '../constants/poemAnalysisMaps'
import { usePlayerStore } from '../store/playerStore'
import { transformApiResultToDynamicPoem } from '../utils/transformPoemAnalysis'
import { poemsMap } from '../data/poems'
import type { PoemData } from '../types/poem'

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

function getScenePillStyle(label: string): { className: string; dot: string } {
  switch (label) {
    case '纯实景':
      return { className: 'bg-[#f6efe5] text-[#6e4b32] border-[#dfc7ad]', dot: '#9a6640' }
    case '实景主导':
      return { className: 'bg-[#ecefe7] text-[#4b5f4b] border-[#c8d3bf]', dot: '#5e7858' }
    case '虚实交织':
      return { className: 'bg-[#f3edf8] text-[#644f80] border-[#d8c7eb]', dot: '#7f62a3' }
    case '联想主导':
      return { className: 'bg-[#f8eddf] text-[#7d5438] border-[#e5c8a6]', dot: '#ab7246' }
    case '纯主观':
      return { className: 'bg-[#f6e7e2] text-[#7a4740] border-[#e3c0b5]', dot: '#a85c4e' }
    default:
      if (label.includes('月')) {
        return { className: 'bg-[#f6f0df] text-[#7d6340] border-[#e5d2a7]', dot: '#c59a44' }
      }
      if (label.includes('城')) {
        return { className: 'bg-[#ece8e2] text-[#6d5648] border-[#d7cabd]', dot: '#9a7d67' }
      }
      if (label.includes('云') || label.includes('雪山')) {
        return { className: 'bg-[#e8eef6] text-[#4e617d] border-[#c8d6ea]', dot: '#7088ab' }
      }
      if (label.includes('黄沙') || label.includes('楼兰')) {
        return { className: 'bg-[#f7eddc] text-[#8a643a] border-[#e6d0a8]', dot: '#c18a45' }
      }
      if (label.includes('山')) {
        return { className: 'bg-[#efe9df] text-[#6c5a45] border-[#d9ccb8]', dot: '#9d7b58' }
      }
      return { className: 'bg-[#f3eee7] text-[#5e5249] border-[#d9cec1]', dot: '#8d7a67' }
  }
}

function getEmotionPillStyle(label: string): { className: string; dot: string } {
  switch (label) {
    case '极低沉':
      return { className: 'bg-[#eaf0f5] text-[#3d4d67] border-[#c7d5e6]', dot: '#4f6485' }
    case '低沉':
      return { className: 'bg-[#eaf0f5] text-[#42536e] border-[#c7d5e6]', dot: '#5c7190' }
    case '沉静/克制':
      return { className: 'bg-[#edf3e8] text-[#4a5d45] border-[#c8d6bc]', dot: '#6a805d' }
    case '平稳/过渡':
      return { className: 'bg-[#ecf4e7] text-[#526646] border-[#c6d9bd]', dot: '#6f875c' }
    case '回升/坚定':
      return { className: 'bg-[#ecf0f8] text-[#4b5d7a] border-[#c9d6ec]', dot: '#657fa8' }
    case '昂扬':
      return { className: 'bg-[#f8ecde] text-[#83563a] border-[#e4c3a0]', dot: '#b77443' }
    case '顶峰':
      return { className: 'bg-[#f7e6df] text-[#82463f] border-[#e2b9ad]', dot: '#b4534a' }
    default:
      if (label.includes('沉') || label.includes('落')) {
        return { className: 'bg-[#e8eef5] text-[#445874] border-[#c9d7e7]', dot: '#5d7598' }
      }
      if (label.includes('回望') || label.includes('回升') || label.includes('回环')) {
        return { className: 'bg-[#f1e8df] text-[#7c5842] border-[#decab6]', dot: '#ac7654' }
      }
      if (label.includes('蓄') || label.includes('抬') || label.includes('坚')) {
        return { className: 'bg-[#e8f1e8] text-[#4f6a53] border-[#c5d9c7]', dot: '#6a8d6d' }
      }
      if (label.includes('顶')) {
        return { className: 'bg-[#f6e4dd] text-[#874841] border-[#e4bbb0]', dot: '#ba564c' }
      }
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
4. keywords 数量为 1~3，reason 不超过 30 字
5. 严禁在任何字段中输出坐标/公式/数值映射，例如：X=3.0、Y=1.0、a=、b=、(x,y)、Z1=、复平面坐标`

function stripCoordinateText(raw: string): string {
  return raw
    .replace(/[XYab]\s*=\s*[-+]?\d+(?:\.\d+)?/gi, '')
    .replace(/\(\s*[-+]?\d+(?:\.\d+)?\s*,\s*[-+]?\d+(?:\.\d+)?\s*\)/g, '')
    .replace(/Z\d*\s*=\s*\([^)]*\)/gi, '')
    .replace(/复平面坐标|坐标映射|数值映射/g, '')
    .replace(/，\s*，/g, '，')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

function getLineIndexTone(lineIndex: number, isActive: boolean): string {
  const tones = [
    isActive
      ? 'bg-[#ead3c6] text-[#8c533d] border-[#d6a88b] shadow-[0_8px_18px_rgba(140,83,61,0.18)]'
      : 'bg-[#f4e5dc] text-[#a06249] border-[#e3c0ad]',
    isActive
      ? 'bg-[#dce9de] text-[#4f7558] border-[#aec8b4] shadow-[0_8px_18px_rgba(79,117,88,0.16)]'
      : 'bg-[#e8f1e7] text-[#63806a] border-[#c6d8c9]',
    isActive
      ? 'bg-[#dce3f1] text-[#4f658a] border-[#b3c1dd] shadow-[0_8px_18px_rgba(79,101,138,0.16)]'
      : 'bg-[#e8eef8] text-[#667ea8] border-[#c8d3ea]',
    isActive
      ? 'bg-[#efe2c9] text-[#8a6840] border-[#d9bf8f] shadow-[0_8px_18px_rgba(138,104,64,0.16)]'
      : 'bg-[#f7eedf] text-[#a17a45] border-[#e7d2af]',
  ]

  return tones[(Math.max(1, lineIndex) - 1) % tones.length]
}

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
      reason: typeof line.reason === 'string' ? stripCoordinateText(line.reason) : '',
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
  const [selectedSample, setSelectedSample] = useState<'shitoucheng' | 'congjunxing' | null>(null)
  const loadPoemAndPlay = usePlayerStore(s => s.loadPoemAndPlay)
  const clearPoem = usePlayerStore(s => s.clearPoem)

  const sampleTrajectoryMap: Record<'shitoucheng' | 'congjunxing', TrajectoryType> = {
    shitoucheng: '回环型',
    congjunxing: '上扬型',
  }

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
    setSelectedSample(null)
    clearPoem()
  }

  function buildResultFromPoem(poem: PoemData, trajectoryType: TrajectoryType): ApiResult {
    return {
      title: poem.title,
      author: poem.author,
      trajectory_type: trajectoryType,
      overall_summary: poem.productConclusion,
      lines: poem.lines.map((line, i) => ({
        line_index: i + 1,
        text: line.text,
        scene_label: line.sceneLabel as SceneLabel,
        emotion_label: line.emotionLabel as EmotionLabel,
        keywords: line.realTokens,
        reason: line.studentSummary,
        needs_review: false,
      })),
    }
  }

  function loadSamplePoem(id: 'shitoucheng' | 'congjunxing') {
    const poem = poemsMap[id]
    const trajectoryType = sampleTrajectoryMap[id]
    const mockResult = buildResultFromPoem(poem, trajectoryType)
    setTitle(mockResult.title)
    setAuthor(mockResult.author)
    setText(mockResult.lines.map(l => l.text).join('\n'))
    setResult(mockResult)
    setExpanded(null)
    setActiveLine(1)
    setSelectedSample(id)
    loadPoemAndPlay(poem, {
      trajectoryType,
      overallSummary: poem.productConclusion,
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
    setSelectedSample(null)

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
      setExpanded(null)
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
      className="analysis-workbench relative min-h-screen md:h-[100dvh] w-full p-2 md:p-3 md:overflow-hidden"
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

      <div className="relative mx-auto max-w-[1460px] md:h-full flex flex-col">
        <div className="workbench-hero mist-panel mb-2 md:p-4 p-4 md:mb-3 transition-transform duration-300 hover:-translate-y-[1px]">
          <h2 className="poem-display text-[22px] md:text-[30px] leading-[1.2] text-[var(--ink-main)] font-semibold tracking-[0.03em]">
            古诗情绪轨迹 AI 分析工作台
          </h2>
          <p className="text-[13px] md:text-[15px] leading-6 text-[var(--ink-soft)] mt-2 max-w-[1100px]">
            本平台生成的分析为AI辅助参考，输入四句古诗，调用阿里百炼模型进行结构化标注。旨在帮助同学们打开思路、启发讨论，不代表唯一正确答案。欢迎你和老师一起探讨、修正。
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[1fr_1.25fr] xl:items-stretch gap-2 md:gap-3 md:flex-1 md:min-h-0">
          <div className="workbench-card workbench-input-panel mist-panel p-4 md:p-5 transition-all duration-300 hover:-translate-y-[1px] hover:shadow-[0_22px_54px_rgba(42,31,23,0.18)] md:min-h-0 md:max-h-[calc(100dvh-220px)] md:overflow-y-auto xl:h-full">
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
                  className="field-shell mt-2 w-full rounded-[10px] px-4 py-2.5 text-[15px] md:text-[16px] text-[var(--ink-main)] outline-none transition-all duration-200 focus:ring-2 focus:ring-[rgba(138,98,70,0.28)] focus:shadow-[0_14px_30px_rgba(42,31,23,0.12)]"
                />
              </label>
              <label className="field-label text-[16px] md:text-[17px] text-[#2d4742]">
                作者
                <input
                  value={author}
                  onChange={e => setAuthor(e.target.value)}
                  placeholder="请输入作者姓名"
                  className="field-shell mt-2 w-full rounded-[10px] px-4 py-2.5 text-[15px] md:text-[16px] text-[var(--ink-main)] outline-none transition-all duration-200 focus:ring-2 focus:ring-[rgba(138,98,70,0.28)] focus:shadow-[0_14px_30px_rgba(42,31,23,0.12)]"
                />
              </label>
            </div>

            <label className="field-label block mt-4 text-[16px] md:text-[17px] text-[#2d4742]">
              全文（仅支持四句）
              <textarea
                value={text}
                onChange={e => setText(e.target.value)}
                rows={6}
                placeholder="请输入四句古诗，支持逗号、句号或换行分隔。"
                className="field-shell mt-2 w-full rounded-[10px] px-4 py-3 text-[15px] md:text-[16px] leading-7 text-[var(--ink-main)] outline-none transition-all duration-200 focus:ring-2 focus:ring-[rgba(138,98,70,0.28)] focus:shadow-[0_14px_30px_rgba(42,31,23,0.12)]"
              />
            </label>

            <div className="mt-4 flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={analyzePoem}
                disabled={loading}
                className="primary-action poem-display rounded-[10px] bg-[#7f5b42] text-[#fff8f1] text-[16px] md:text-[18px] tracking-[0.06em] px-6 py-3 hover:bg-[#6e4e38] disabled:opacity-60 shadow-[0_18px_36px_rgba(54,38,28,0.22)] transition-all duration-200 hover:-translate-y-[1px] active:translate-y-0"
              >
                {loading ? '分析中...' : '开始分析'}
              </button>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[13px] text-[#6e5747]">示例</span>
                <button
                  type="button"
                  onClick={() => loadSamplePoem('shitoucheng')}
                  disabled={loading}
                  className={`secondary-action rounded-[10px] border text-[14px] md:text-[15px] tracking-[0.02em] px-4 py-2.5 disabled:opacity-60 shadow-[0_10px_22px_rgba(42,31,23,0.1)] transition-all duration-200 hover:-translate-y-[1px] active:translate-y-0 ${selectedSample === 'shitoucheng' ? 'border-[#9d7659] bg-[rgba(238,226,212,0.95)] text-[#5b402f]' : 'border-[rgba(136,109,82,0.2)] bg-[rgba(255,250,244,0.82)] text-[#6e5747] hover:bg-[rgba(246,238,229,0.96)]'}`}
                >
                  石头城
                </button>
                <button
                  type="button"
                  onClick={() => loadSamplePoem('congjunxing')}
                  disabled={loading}
                  className={`secondary-action rounded-[10px] border text-[14px] md:text-[15px] tracking-[0.02em] px-4 py-2.5 disabled:opacity-60 shadow-[0_10px_22px_rgba(42,31,23,0.1)] transition-all duration-200 hover:-translate-y-[1px] active:translate-y-0 ${selectedSample === 'congjunxing' ? 'border-[#9d7659] bg-[rgba(238,226,212,0.95)] text-[#5b402f]' : 'border-[rgba(136,109,82,0.2)] bg-[rgba(255,250,244,0.82)] text-[#6e5747] hover:bg-[rgba(246,238,229,0.96)]'}`}
                >
                  从军行
                </button>
              </div>
            </div>

            {error && <div className="feedback-error mt-4 rounded-[10px] bg-[#f7ebe7] border border-[#e2c8bd] text-[#8b5646] px-4 py-3 text-[14px]">{error}</div>}
          </div>

          <div className="workbench-card workbench-result-panel mist-panel p-3.5 md:p-4 transition-all duration-300 hover:-translate-y-[1px] hover:shadow-[0_22px_54px_rgba(42,31,23,0.18)] md:min-h-0 md:max-h-[calc(100dvh-220px)] md:overflow-y-auto xl:h-full">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="workbench-section-title text-[18px] md:text-[20px] text-[#1f3b36] font-bold tracking-[0.06em]">格式化分析结果</div>
              <div className="flex items-center gap-2">
                {trajectoryHint && (
                  <div className="meta-pill trajectory-pill text-[12px] md:text-[13px] text-[#5f4a38] bg-[rgba(255,250,244,0.76)] border border-[rgba(136,109,82,0.24)] rounded-full px-3 py-1 font-semibold">
                    走势：<span className="text-[#7a4f34] font-bold">{trajectoryHint.type}</span>
                  </div>
                )}
              </div>
            </div>

            {result ? (
              <div className="space-y-3 fade-in">
                <div className="summary-sheet parchment-panel p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="text-[17px] md:text-[19px] text-[#1f3b36] font-bold">{result.title}</div>
                    <div className="text-[13px] md:text-[14px] text-[#5c7a73] font-medium">· {result.author}</div>
                    <span className="summary-badge ml-auto text-[12px] md:text-[13px] text-[#6d5846] bg-[rgba(255,248,240,0.88)] border border-[rgba(136,109,82,0.16)] rounded-full px-2.5 py-1 font-semibold">
                      轨迹类型：<span className="text-[#7a4f34] font-bold">{result.trajectory_type}</span>
                    </span>
                  </div>
                  <div className="text-[14px] md:text-[15px] leading-6 text-[#45635d] mt-2 line-clamp-2">
                    {result.overall_summary}
                  </div>
                </div>

                <div className="result-section-title text-[16px] md:text-[17px] text-[#23413b] font-bold tracking-[0.04em]">逐句结构化标注</div>
                <div className="grid grid-cols-1 gap-2">
                  {result.lines.map(line => {
                    const isOpen = expanded === line.line_index
                    const isActive = activeLine === line.line_index
                    const lineIndexTone = getLineIndexTone(line.line_index, isActive)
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
                        className={`analysis-line-card text-left rounded-[10px] border border-[rgba(136,109,82,0.18)] bg-[linear-gradient(180deg,rgba(251,247,239,0.92),rgba(245,237,227,0.82))] px-4 py-3 shadow-[0_10px_22px_rgba(42,31,23,0.10)] transition-all duration-300 hover:-translate-y-[1px] hover:shadow-[0_14px_28px_rgba(42,31,23,0.14)] ${isOpen ? 'ring-2 ring-[rgba(138,98,70,0.24)]' : ''} ${isActive ? 'ring-2 ring-[rgba(116,96,74,0.28)] shadow-[0_14px_28px_rgba(72,52,37,0.18)]' : ''}`}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`analysis-index mt-0.5 h-7 w-7 rounded-[8px] border flex items-center justify-center font-semibold text-[13px] transition-all ${lineIndexTone}`}>
                            {line.line_index}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-2.5">
                              <div className="text-[15px] md:text-[16px] leading-6 text-[#1f3b36] font-semibold md:pr-2">
                                {line.text}
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 md:justify-end md:max-w-[55%]">
                                <Pill kind="scene" label={line.scene_label} />
                                <Pill kind="emotion" label={line.emotion_label} />
                                {line.needs_review && (
                                  <span className="inline-flex items-center rounded-full border border-[#e1c7bc] bg-[#f7ebe7] px-3 py-1.5 text-[14px] text-[#8b5646] font-semibold">
                                    建议复核
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="analysis-toggle text-[#5b7a73] text-[14px] md:text-[15px] mt-1">
                            {isOpen ? '收起' : '展开'}
                          </div>
                        </div>

                        <div
                          className={`grid grid-cols-1 md:grid-cols-2 gap-2.5 mt-3 overflow-hidden transition-all duration-200 ${isOpen ? 'max-h-[280px] opacity-100' : 'max-h-0 opacity-0'}`}
                        >
                          <div className="analysis-detail-card rounded-[10px] border border-[rgba(136,109,82,0.16)] bg-[rgba(255,249,243,0.84)] px-4 py-3">
                            <div className="text-[13px] text-[#4f6b64] font-semibold tracking-[0.03em]">关键词</div>
                            <div className="text-[16px] md:text-[17px] text-[#23413b] font-bold mt-1">
                              {line.keywords.join('、') || '无'}
                            </div>
                          </div>
                          <div className="analysis-detail-card rounded-[10px] border border-[rgba(136,109,82,0.16)] bg-[rgba(255,249,243,0.84)] px-4 py-3">
                            <div className="text-[13px] text-[#4f6b64] font-semibold tracking-[0.03em]">判断理由</div>
                            <div className="text-[15px] md:text-[16px] text-[#25413c] leading-7 mt-1 font-medium">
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
