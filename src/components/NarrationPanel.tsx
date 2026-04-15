import { useMemo } from 'react'
import { usePlayerStore } from '../store/playerStore'
import { getNarrationStateFromPoem } from '../animation/timeline'
import type { PoemData } from '../types/poem'

// narration-title → 宋体（CSS 里 !important 保证生效）
// narration-body  → 楷体

function HighlightedLine({
  text,
  tokens,
  className,
}: {
  text: string
  tokens: string[]
  className: string
}) {
  if (!tokens || tokens.length === 0) return <span>{text}</span>
  const sortedTokens = [...tokens].sort((a, b) => b.length - a.length)
  const regex = new RegExp(`(${sortedTokens.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g')
  const parts = text.split(regex)
  return (
    <>
      {parts.map((part, i) =>
        tokens.includes(part)
          ? <span key={i} className={className}>{part}</span>
          : <span key={i}>{part}</span>
      )}
    </>
  )
}

function PoemCard({ poem, elapsed }: { poem: PoemData; elapsed: number }) {
  const narr = getNarrationStateFromPoem(elapsed, poem)
  const { phase, lineIdx, subStep } = narr
  const line = lineIdx >= 0 && lineIdx < poem.lines.length ? poem.lines[lineIdx] : null

  const focusText = useMemo(() => {
    if (!line) return ''
    return `${line.pointLabel} · ${line.sceneLabel} · ${line.emotionLabel}`
  }, [line])

  /* ── intro 阶段：展示完整诗文 ── */
  if (phase === 'intro') {
    return (
      <div className="flex flex-col h-full p-5 gap-4">
        <div className="text-center mt-4">
          {/* 诗题：宋体，独占一行，特大 */}
          <div className="narration-title text-4xl font-bold text-[#2d3c39] mb-3 tracking-[0.15em]">
            《{poem.title}》
          </div>
          {/* 朝代·作者：宋体，独占一行 */}
          <div className="narration-title text-xl text-[#617670] mb-6 tracking-widest">
            {poem.dynasty} · {poem.author}
          </div>
          {/* 诗句：楷体，大字宽行 */}
          {poem.lines.map((ln, i) => (
            <div key={i} className="narration-body text-2xl text-[#435753] leading-loose tracking-[0.2em] mb-1">
              {ln.text}
            </div>
          ))}
        </div>
      </div>
    )
  }

  /* ── 结论阶段 ── */
  if (phase === 'params' || phase === 'product') {
    return (
      <div className="flex flex-col h-full p-5 gap-4 overflow-y-auto">
        <div className="rounded-lg border border-[#bfd0ca] bg-[#edf3f1] p-4 shadow-[0_6px_16px_rgba(30,47,43,0.08)]">
          <div className="narration-title text-base font-bold tracking-wide text-[#4c6a92] mb-2">
            {phase === 'product' ? '全诗结论' : '整体轨迹观察'}
          </div>
          <div className="narration-body text-xl text-[#37504a] leading-relaxed">
            {phase === 'product'
              ? poem.productConclusion || '轨迹已完整生成，观察情绪整体走势。'
              : '四个点连成一条完整轨迹，能直接看出诗歌情绪的整体方向。'}
          </div>
        </div>
      </div>
    )
  }

  if (!line) return null

  /* ── 逐句解析阶段 ── */
  return (
    <div className="flex flex-col h-full p-5 gap-4 overflow-y-auto">

      {/* 标签行 */}
      <div className="narration-title flex items-center gap-2 text-base">
        <span className="rounded-full px-3 py-1 border bg-[#edf3f9] text-[#4c6a92] border-[#c4d1df]">
          {line.pointLabel}
        </span>
        <span className="text-[#617670]">{focusText}</span>
      </div>

      {/* 诗句卡片：宋体大字 */}
      <div className="rounded-lg border border-[#bfd0ca] bg-[#edf3f1] p-4 text-center shadow-[0_6px_16px_rgba(30,47,43,0.08)]">
        <div className="narration-title text-4xl tracking-[0.22em] text-[#2d3c39] font-bold mb-3">
          {subStep === 'real' && line.realTokens.length > 0
            ? <HighlightedLine text={line.text} tokens={line.realTokens} className="token-real" />
            : line.text}
        </div>
        <div className="narration-title text-xl font-semibold text-[#4c6a92]">
          {line.emotionLabel}
        </div>
      </div>

      {/* 一句讲解：楷体正文 */}
      <div className="rounded-lg border border-[#bfd0e2] bg-[#f3f7f6] p-4 shadow-[0_6px_14px_rgba(30,47,43,0.06)]">
        <div className="narration-title text-sm font-bold tracking-widest text-[#4c6660] mb-2">
          一句讲解
        </div>
        <div className="narration-body text-xl text-[#37504a] leading-relaxed">
          {line.studentSummary}
        </div>
      </div>

      {/* 关键词 */}
      {line.realTokens.length > 0 && (
        <div className="rounded-lg border border-[#cad9d4] bg-[#f3f7f6] p-4 shadow-[0_6px_14px_rgba(30,47,43,0.06)]">
          <div className="narration-title text-sm font-bold tracking-widest text-[#58706a] mb-2">
            关键词
          </div>
          <div className="narration-body text-xl text-[#37504a] leading-relaxed">
            {line.realTokens.join(' / ')}
          </div>
        </div>
      )}

      {/* 讲解延展：楷体，支持 HTML 红色高亮 */}
      <div className="rounded-lg border border-[#cad9d4] bg-[#f3f7f6] p-4 shadow-[0_6px_14px_rgba(30,47,43,0.06)]">
        <div className="narration-title text-sm font-bold tracking-widest text-[#58706a] mb-2">
          讲解延展
        </div>
        <div
          className="narration-body text-xl text-[#4c6660] leading-relaxed"
          dangerouslySetInnerHTML={{ __html: line.teachingNarration }}
        />
      </div>
    </div>
  )
}

export function NarrationPanel() {
  const mode = usePlayerStore(s => s.mode)
  const currentPoem = usePlayerStore(s => s.currentPoem)
  const elapsed = usePlayerStore(s => s.elapsed)

  if (mode === 'idle' || !currentPoem) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6 text-center gap-4">
        <div className="narration-title text-2xl font-semibold text-[#2d3c39] mb-2">
          等待分析...
        </div>
        <div className="narration-body text-xl text-[#4c6660]">
          请在上方工作台输入一首四句古诗
        </div>
        <div className="narration-body text-lg text-[#617670] opacity-70">
          AI 分析完成后，这里将同步展示逐句解析
        </div>
      </div>
    )
  }

  return (
    <div className="h-full overflow-hidden flex flex-col">
      <div className="px-4 pt-4 pb-3 border-b border-[#bfd0ca] bg-[#e8efed]">
        {/* 诗题：宋体，独占一行，大 */}
        <div className="narration-title text-2xl font-bold text-[#2d3c39] leading-snug">
          《{currentPoem.title}》
        </div>
        {/* 朝代·作者：宋体，独占一行，略小 */}
        <div className="narration-title text-base text-[#617670] mt-1">
          {currentPoem.dynasty} · {currentPoem.author} · 逐句解析
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        <PoemCard poem={currentPoem} elapsed={elapsed} />
      </div>
    </div>
  )
}
