import { useMemo } from 'react'
import { usePlayerStore } from '../store/playerStore'
import { getNarrationStateFromPoem } from '../animation/timeline'
import type { PoemData } from '../types/poem'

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
  const escapedTokens = sortedTokens.map(t =>
    t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  )
  const regex = new RegExp(`(${escapedTokens.join('|')})`, 'g')
  const parts = text.split(regex)

  return (
    <>
      {parts.map((part, i) =>
        tokens.includes(part) ? (
          <span key={i} className={className}>{part}</span>
        ) : (
          <span key={i}>{part}</span>
        )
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

  if (phase === 'intro') {
    return (
      <div className="flex flex-col h-full p-4 md:p-5 gap-3">
        <div className="text-center mt-1 md:mt-2">
          <div className="text-2xl font-bold text-[#2d3c39] mb-1">《{poem.title}》</div>
          <div className="text-sm text-[#617670] mb-3">{poem.author}</div>
          {poem.lines.map((ln, i) => (
            <div key={i} className="text-[15px] md:text-base text-[#435753] leading-relaxed tracking-[0.08em]">
              {ln.text}
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (phase === 'params' || phase === 'product') {
    return (
      <div className="flex flex-col h-full p-4 md:p-5 gap-3 overflow-y-auto">
        <div className="rounded-lg border border-[#bfd0ca] bg-[#edf3f1] p-3 shadow-[0_6px_16px_rgba(30,47,43,0.08)]">
          <div className="text-xs font-semibold tracking-wide text-[#4c6a92]">
            {phase === 'product' ? '全诗结论' : '整体轨迹观察'}
          </div>
          <div className="text-sm text-[#37504a] mt-1 leading-relaxed">
            {phase === 'product'
              ? poem.productConclusion || '轨迹已完整生成，观察情绪整体走势。'
              : '四个点连成一条完整轨迹，能直接看出诗歌情绪的整体方向。'}
          </div>
        </div>
      </div>
    )
  }

  if (!line) return null

  return (
    <div className="flex flex-col h-full p-4 md:p-5 gap-3 overflow-y-auto">
      <div className="flex items-center gap-2 text-xs">
        <span className="rounded-full px-2 py-0.5 border bg-[#edf3f9] text-[#4c6a92] border-[#c4d1df]">
          {line.pointLabel}
        </span>
        <span className="text-[#617670]">当前焦点：{focusText}</span>
      </div>

      <div className="rounded-lg border border-[#bfd0ca] bg-[#edf3f1] p-3 text-center shadow-[0_6px_16px_rgba(30,47,43,0.08)]">
        <div className="text-xl md:text-2xl tracking-[0.15em] text-[#2d3c39] font-bold mb-2">
          {subStep === 'real' && line.realTokens.length > 0 ? (
            <HighlightedLine text={line.text} tokens={line.realTokens} className="token-real" />
          ) : (
            line.text
          )}
        </div>
        <div className="text-sm font-semibold text-[#4c6a92]">{line.emotionLabel}</div>
      </div>

      <div className="rounded-lg border border-[#bfd0e2] bg-[#f3f7f6] p-3 shadow-[0_6px_14px_rgba(30,47,43,0.06)]">
        <div className="text-xs font-medium text-[#4c6660] uppercase tracking-wide mb-1">一句讲解</div>
        <div className="text-sm text-[#37504a] leading-relaxed">{line.studentSummary}</div>
      </div>

      {line.realTokens.length > 0 && (
        <div className="rounded-lg border border-[#cad9d4] bg-[#f3f7f6] p-3 shadow-[0_6px_14px_rgba(30,47,43,0.06)]">
          <div className="text-xs text-[#58706a] mb-1">关键词</div>
          <div className="text-sm text-[#37504a] leading-relaxed">{line.realTokens.join(' / ')}</div>
        </div>
      )}

      <div className="rounded-lg border border-[#cad9d4] bg-[#f3f7f6] p-3 shadow-[0_6px_14px_rgba(30,47,43,0.06)]">
        <div className="text-xs text-[#58706a] mb-1">讲解延展</div>
        <div className="text-xs text-[#4c6660] leading-relaxed">{line.teachingNarration}</div>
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
      <div className="h-full flex flex-col items-center justify-center p-6 text-center gap-3">
        <div className="text-[#4c6660] text-sm leading-relaxed">
          <div className="text-lg font-semibold text-[#2d3c39] mb-2">等待分析...</div>
          <div>请在上方工作台输入一首四句古诗</div>
          <div className="text-xs mt-1 opacity-70">AI 分析完成后，这里将同步展示逐句解析</div>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full overflow-hidden flex flex-col">
      <div className="px-3 pt-3 pb-2 border-b border-[#bfd0ca] bg-[#e8efed]">
        <div className="text-xs text-[#4c6660]">
          《{currentPoem.title}》· {currentPoem.author} · 逐句解析
        </div>
      </div>
      <div className="flex-1 overflow-hidden">
        <PoemCard poem={currentPoem} elapsed={elapsed} />
      </div>
    </div>
  )
}
