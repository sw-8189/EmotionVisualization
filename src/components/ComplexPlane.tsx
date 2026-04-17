import { useEffect, useRef, useState } from 'react'
import { usePlayerStore } from '../store/playerStore'
import { getCanvasStateFromPoem, getNarrationStateFromPoem } from '../animation/timeline'
import { renderFrame, SCHEME_COOL, SCHEME_WARM, loadPoetImage, getPoetImage } from '../canvas/drawUtils'
import backgroundImage from '../asset/image/底图.png'
import { PoetBadge } from './PoetBadge'
import { getKnownPoetPortraitEntries, getPoetPortraitUrl } from '../constants/poetPortraits'

function HighlightedText({ text, tokens, className }: { text: string; tokens: string[]; className: string }) {
  if (!tokens.length) return <span>{text}</span>
  const sorted = [...tokens].sort((a, b) => b.length - a.length)
  const escaped = sorted.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const regex = new RegExp(`(${escaped.join('|')})`, 'g')
  const parts = text.split(regex)
  return (
    <>{parts.map((part, i) =>
      tokens.includes(part)
        ? <span key={i} className={className}>{part}</span>
        : <span key={i}>{part}</span>
    )}</>
  )
}

export function ComplexPlane() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const shellRef = useRef<HTMLDivElement>(null)
  const dprRef = useRef(1)
  const openProgressRef = useRef(0)

  const mode = usePlayerStore(s => s.mode)
  const currentPoem = usePlayerStore(s => s.currentPoem)
  const elapsed = usePlayerStore(s => s.elapsed)
  const clearPoem = usePlayerStore(s => s.clearPoem)
  const togglePlay = usePlayerStore(s => s.togglePlay)
  const seekTo = usePlayerStore(s => s.seekTo)
  const elapsedRef = useRef(elapsed)

  useEffect(() => { elapsedRef.current = elapsed }, [elapsed])

  const [imagesLoaded, setImagesLoaded] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [openProgress, setOpenProgress] = useState(0)
  const [shellWidth, setShellWidth] = useState(0)

  // 仅在有诗歌数据时展开卷轴，切换诗歌时重新展开
  useEffect(() => {
    if (mode === 'dynamic') {
      setIsOpen(false)
      const t = setTimeout(() => setIsOpen(true), 120)
      return () => clearTimeout(t)
    } else {
      setIsOpen(false)
    }
  }, [mode, currentPoem?.id])

  useEffect(() => {
    openProgressRef.current = openProgress
  }, [openProgress])

  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onChange)
    onChange()
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  useEffect(() => {
    const target = isOpen ? 1 : 0
    const start = openProgressRef.current
    if (Math.abs(target - start) < 0.001) {
      setOpenProgress(target)
      return
    }

    let rafId = 0
    const startedAt = performance.now()
    const duration = target > start ? 920 : 680
    const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)

    const tick = (now: number) => {
      const raw = Math.min((now - startedAt) / duration, 1)
      const eased = easeOutCubic(raw)
      const next = start + (target - start) * eased
      openProgressRef.current = next
      setOpenProgress(next)
      if (raw < 1) rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [isOpen])

  useEffect(() => {
    const shell = shellRef.current
    if (!shell) return

    const updateSize = () => setShellWidth(shell.clientWidth)
    updateSize()

    const observer = new ResizeObserver(() => updateSize())
    observer.observe(shell)
    return () => observer.disconnect()
  }, [])

  // 预加载诗人图片
  useEffect(() => {
    const loadWithRetry = async ([author, imageUrl]: [string, string]) => {
      try {
        await loadPoetImage(author, imageUrl)
      } catch {
        try {
          await loadPoetImage(author, imageUrl)
        } catch {
          return null
        }
      }
      return true
    }

    Promise.all(getKnownPoetPortraitEntries().map(loadWithRetry)).finally(() => setImagesLoaded(true))
  }, [])

  // 坐标轴定义动画
  const narr = currentPoem ? getNarrationStateFromPoem(elapsed, currentPoem) : null
  const canvasState = currentPoem ? getCanvasStateFromPoem(elapsed, currentPoem) : null
  const axisOpacity = canvasState?.axisOpacity ?? 0
  const currentLine = narr?.phase === 'line' && narr.lineIdx >= 0 && currentPoem
    ? currentPoem.lines[narr.lineIdx] ?? null
    : null
  const poetAuthor = currentPoem?.author ?? ''
  const poetPortraitSrc = poetAuthor ? getPoetPortraitUrl(poetAuthor) : null

  const [defsMoved, setDefsMoved] = useState(false)
  const [defsTextStage, setDefsTextStage] = useState<0 | 1 | 2>(0)
  const [axisDefUnlocked, setAxisDefUnlocked] = useState(false)

  useEffect(() => {
    if (defsMoved) return
    if (axisOpacity >= 0.95) {
      const t = setTimeout(() => setDefsMoved(true), 120)
      return () => clearTimeout(t)
    }
  }, [axisOpacity, defsMoved])

  useEffect(() => {
    if (defsTextStage !== 0) return
    if (axisOpacity > 0) setDefsTextStage(1)
  }, [axisOpacity, defsTextStage])


  // 按 X 解锁纵轴定义
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const tag = target?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if ((e.key === 'x' || e.key === 'X') && !axisDefUnlocked) {
        e.preventDefault()
        setAxisDefUnlocked(true)
        setDefsTextStage(2)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [axisDefUnlocked])

  // 右侧解析面板按 X 逐步揭示
  const [titleStage, setTitleStage] = useState<0 | 1 | 2 | 3>(0)
  const [revealStage, setRevealStage] = useState<0 | 1 | 2 | 3>(0)
  const lastLineIdRef = useRef<string | null>(null)

  useEffect(() => {
    const lineId = currentLine?.id ?? null
    if (lineId === lastLineIdRef.current) return
    lastLineIdRef.current = lineId
    setRevealStage(0)
    setTitleStage(0)
    if (!lineId) return
    const timers = [
      setTimeout(() => setTitleStage(1), 50),
      setTimeout(() => setTitleStage(2), 220),
      setTimeout(() => setTitleStage(3), 390),
    ]
    return () => timers.forEach(clearTimeout)
  }, [currentLine?.id])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const tag = target?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (!currentLine) return
      if (e.key === 'x' || e.key === 'X') {
        if (e.repeat) return
        e.preventDefault()
        setRevealStage(s => (s < 3 ? ((s + 1) as 0 | 1 | 2 | 3) : s))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [currentLine])

  // ---- Global playback keyboard shortcuts ----
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const tag = target?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return
      if (e.altKey || e.ctrlKey || e.metaKey) return

      if (e.code === 'Space') {
        e.preventDefault()
        togglePlay()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        seekTo(elapsedRef.current + 5)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        seekTo(elapsedRef.current - 5)
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault()
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(() => {})
        } else {
          document.exitFullscreen().catch(() => {})
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [togglePlay, seekTo])

  // ---- Resize ----
  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return
    const observer = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect
      const dpr = window.devicePixelRatio || 1
      dprRef.current = dpr
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      const ctx = canvas.getContext('2d')
      if (ctx) {
        // Always reset transform before drawing to prevent cumulative scaling.
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        drawCanvas(ctx, width, height)
      }
    })
    observer.observe(container)
    return () => observer.disconnect()
  }, [mode, currentPoem, elapsed, imagesLoaded])

  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dprRef.current, 0, 0, dprRef.current, 0, 0)
    drawCanvas(ctx, container.clientWidth, container.clientHeight)
  }, [elapsed, mode, currentPoem, imagesLoaded])

  function drawCanvas(ctx: CanvasRenderingContext2D, w: number, h: number) {
    if (mode === 'idle' || !currentPoem) {
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = '#f2eadd'
      ctx.fillRect(0, 0, w, h)
      return
    }
    const state = getCanvasStateFromPoem(elapsed, currentPoem)
    const poetImage = imagesLoaded ? getPoetImage(currentPoem.author) : null
    const scheme = currentPoem.id === 'congjunxing' ? SCHEME_WARM : SCHEME_COOL
    renderFrame(ctx, w, h, currentPoem, state, scheme, poetImage, { fullscreen: isFullscreen })
  }

  const isIdle = mode === 'idle' || !currentPoem
  const rodWidth = 44
  const leftRodOverlap = 20
  const rightRodOverlap = 12
  const collapsedPaperWidth = 42
  const maxPaperWidth = shellWidth > 0
    ? Math.max(collapsedPaperWidth, shellWidth - rodWidth * 2)
    : collapsedPaperWidth
  const visiblePaperWidth = collapsedPaperWidth + (maxPaperWidth - collapsedPaperWidth) * openProgress
  const bodyWidth = visiblePaperWidth + leftRodOverlap + rightRodOverlap
  const bodyLeft = rodWidth - leftRodOverlap
  const rightRodLeft = rodWidth + visiblePaperWidth
  const contentTrackWidth = visiblePaperWidth + rightRodOverlap
  const paperRevealProgress = Math.max(0, Math.min(1, (openProgress - 0.26) / 0.74))
  const leftContentInset = 8 + (1 - openProgress) * 8
  const rightContentInset = (1 - openProgress) * 10
  const leftSleeveWidth = 16 + (1 - openProgress) * 8
  const trailingCuffWidth = 10 + (1 - openProgress) * 14
  const contentVisibility = Math.pow(paperRevealProgress, 1.35)
  const showAxisLegend = !isIdle && axisOpacity > 0.18 && contentVisibility > 0.28
  const axisDefinitionItems = [
    { key: 'x', title: '横轴', shortDescription: '实景虚实', orientation: 'horizontal' as const },
    { key: 'y', title: '纵轴', shortDescription: '情感起伏', orientation: 'vertical' as const },
  ]

  return (
    <div
      className="ancient-scroll flex items-center justify-center overflow-hidden font-notoSansSC w-full h-full relative"
      style={{
        backgroundImage: `linear-gradient(180deg, rgba(21, 18, 16, 0.28), rgba(21, 18, 16, 0.18)), url(${backgroundImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* 卷轴总容器 */}
      <div
        ref={shellRef}
        className={`scroll-shell drop-shadow-[0_24px_48px_rgba(37,28,21,0.34)] ${isFullscreen ? 'scale-[0.95] -translate-y-[2.2%]' : 'scale-[0.97]'}`}
        style={{
          width: isFullscreen ? '95%' : '95%',
          maxWidth: isFullscreen ? 'none' : '1400px',
          height: isFullscreen ? '91%' : '86%',
        }}
      >
        {/* 左木轴 */}
        <div className="scroll-rod scroll-rod-left absolute inset-y-0 left-0 z-30" style={{ width: `${rodWidth}px` }}>
          <div className="scroll-rod-ink scroll-rod-ink-left" />
          <div className="scroll-rod-collar scroll-rod-collar-left" />
          <div className="scroll-rod-cap scroll-rod-cap-top">
            <span className="scroll-rod-cap-tier scroll-rod-cap-tier-base" />
            <span className="scroll-rod-cap-tier scroll-rod-cap-tier-mid" />
            <span className="scroll-rod-cap-tier scroll-rod-cap-tier-neck" />
            <span className="scroll-rod-cap-tier scroll-rod-cap-tier-finial" />
          </div>
          <div className="scroll-rod-cap scroll-rod-cap-bottom">
            <span className="scroll-rod-cap-tier scroll-rod-cap-tier-base" />
            <span className="scroll-rod-cap-tier scroll-rod-cap-tier-mid" />
            <span className="scroll-rod-cap-tier scroll-rod-cap-tier-neck" />
            <span className="scroll-rod-cap-tier scroll-rod-cap-tier-finial" />
          </div>
        </div>

        {/* 卷轴宣纸（带展开动画） */}
        <div
          className="scroll-body absolute top-0 bottom-0 flex flex-row z-20 overflow-visible border-t-[15px] border-b-[15px] border-[#59514a] transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            left: `${bodyLeft}px`,
            width: `${bodyWidth}px`,
            borderRadius: `${16 - openProgress * 9}px`,
            background: 'radial-gradient(circle at 14% 18%, rgba(81,72,65,0.16), transparent 18%), radial-gradient(circle at 87% 24%, rgba(182,154,120,0.12), transparent 18%), radial-gradient(circle at 16% 84%, rgba(160,138,111,0.14), transparent 20%), radial-gradient(circle at 84% 82%, rgba(74,67,62,0.14), transparent 18%), linear-gradient(180deg, rgba(252,248,242,0.98), rgba(244,237,226,0.98) 52%, rgba(251,247,240,0.98))',
            boxShadow: 'inset 0 0 0 1px rgba(255,252,246,0.5), inset 0 20px 30px rgba(255,252,246,0.42), inset 0 -24px 28px rgba(118,107,93,0.1), 0 24px 40px rgba(36,27,20,0.16)',
            borderImage: 'linear-gradient(90deg, #272524 0%, #575149 18%, #b99666 34%, #413b36 52%, #c8a779 68%, #575149 84%, #272524 100%) 22',
          }}
        >
          {/* 收起状态提示 */}
          {isIdle && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center pointer-events-none select-none overflow-hidden">
              <div className="text-[#8c7a6a] text-xs tracking-widest font-serif opacity-70 [writing-mode:vertical-rl]">待展开</div>
            </div>
          )}
          {/* 底纹 */}
          <div className="absolute inset-0 opacity-[0.05] pointer-events-none"
            style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")` }}
          />
          <div className="scroll-trim scroll-trim-top" />
          <div className="scroll-trim scroll-trim-bottom" />
          <div className="scroll-corner-wash scroll-corner-wash-left" />
          <div className="scroll-corner-wash scroll-corner-wash-right" />
          <div
            className="scroll-leading-cuff pointer-events-none z-20"
            style={{
              width: `${leftSleeveWidth}px`,
              transform: `translateX(${(1 - openProgress) * -4}px)`,
            }}
          />

          {/* 横轴/纵轴 定义文字 */}
          <div
            className="scroll-trailing-cuff pointer-events-none z-20"
            style={{
              width: `${trailingCuffWidth}px`,
              transform: `translateX(${(1 - openProgress) * 3}px)`,
            }}
          />

          {/* 内部固定宽容器 */}
          <div
            className="scroll-content-track flex flex-row h-full overflow-hidden"
            style={{
              width: `${contentTrackWidth}px`,
              marginLeft: `${leftRodOverlap}px`,
              paddingLeft: `${leftContentInset}px`,
              paddingRight: `${rightContentInset}px`,
              opacity: contentVisibility,
            }}
          >

            {/* 左半区：坐标轴 Canvas */}
            <div ref={containerRef} className="scroll-canvas-side w-[50%] h-full relative overflow-hidden">
              <canvas
                ref={canvasRef}
                className="absolute w-full h-full origin-center"
                style={{ display: 'block', left: 0, top: 0, transform: 'none' }}
              />
              {currentPoem && (
                <div className="absolute top-5 left-6 z-10 pointer-events-none">
                  <span className="scroll-title-chip text-sm font-bold tracking-widest text-[#6b4932] bg-[rgba(248,238,223,0.82)] px-3 py-1.5 rounded-[6px] border border-[#8d6a4d]/24 shadow-[0_8px_18px_rgba(43,29,20,0.12)]">
                    《{currentPoem.title}》
                  </span>
                </div>
              )}
              {currentPoem && (
                <div
                  className={`scroll-axis-legend scroll-axis-legend-canvas absolute top-5 right-5 z-10 pointer-events-none transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${showAxisLegend ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'}`}
                >
                  <div className="flex flex-col items-end gap-2">
                    {axisDefinitionItems.map((item, index) => (
                      <div
                        key={item.key}
                        className={`scroll-axis-note scroll-axis-note-compact transition-all duration-500 ${showAxisLegend ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-2'}`}
                        style={{ transitionDelay: showAxisLegend ? `${60 + index * 70}ms` : '0ms' }}
                      >
                        <span className={`scroll-axis-note-icon scroll-axis-note-icon-compact ${item.orientation === 'horizontal' ? 'is-horizontal' : 'is-vertical'}`}>
                          <span className="scroll-axis-note-dot" />
                        </span>
                        <div className="min-w-0">
                          <span className="scroll-axis-note-label">{item.title}</span>
                          <span className="scroll-axis-note-inline-text"> · {item.shortDescription}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 右半区：解析面板 */}
            <div className="scroll-copy-panel w-[50%] h-full relative flex flex-col justify-center items-center p-5 md:p-6 overflow-y-auto overflow-x-hidden min-w-0">

              {/* 逐句解析 */}
              {narr?.phase === 'line' && currentLine && (
                <div className="scroll-line-panel w-full max-w-full flex flex-col items-center animate-[fadeIn_0.5s_ease-out]">
                  <div className="mb-6 flex items-center justify-center gap-4">
                    <PoetBadge
                      author={poetAuthor}
                      imageSrc={poetPortraitSrc}
                      size={74}
                      className="shadow-[0_12px_26px_rgba(42,31,23,0.16)]"
                    />
                    <div className="text-left">
                      <div className="narration-title text-[12px] md:text-[13px] tracking-[0.18em] text-[#8d7766]">诗人</div>
                      <div className="narration-title text-[18px] md:text-[20px] text-[#5d4738] tracking-[0.12em]">
                        {poetAuthor}
                      </div>
                    </div>
                  </div>

                  {/* 当前诗句：宋体，特大加粗 */}
                  <div className="narration-title scroll-poem-line text-3xl md:text-4xl tracking-[0.16em] text-[#2d3c39] font-bold mb-6 drop-shadow-sm text-center max-w-full break-words">
                    <HighlightedText
                      text={currentLine.text.replace(/[，。！？；：、,.!?;:]$/, '')}
                      tokens={currentLine.realTokens}
                      className="text-[#9a5e4a]"
                    />
                  </div>

                  <div className="w-28 h-[2px] bg-[#9a6d4f]/28 mb-8" />

                  <div className="w-full max-w-[92%] min-w-0 flex flex-col">
                    <h3 className="narration-title scroll-section-title text-xl text-[#8c6246] mb-5 font-bold tracking-widest flex items-center gap-2">
                      <span className="w-1 h-5 bg-[#8c6246] rounded-sm" />
                      解析
                    </h3>

                    <div className="narration-body scroll-analysis-body text-xl text-[#4f463e] leading-[2.0]">
                      <div className={`flex gap-2 items-baseline transition-all duration-300 ${titleStage >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}>
                        <span className="narration-title text-[#8c4a4a] font-bold tracking-widest whitespace-nowrap">横轴位置</span>
                        <span className="text-[#8c4a4a] font-bold">：</span>
                        <span className={`break-words transition-all duration-300 ${revealStage >= 1 ? 'opacity-100' : 'opacity-0'}`}>
                          {currentLine.realExplanation}
                        </span>
                      </div>

                      <div className={`mt-5 flex gap-2 items-baseline transition-all duration-300 ${titleStage >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}>
                        <span className="narration-title text-[#8c4a4a] font-bold tracking-widest whitespace-nowrap">纵轴位置</span>
                        <span className="text-[#8c4a4a] font-bold">：</span>
                        <span className={`break-words transition-all duration-300 ${revealStage >= 2 ? 'opacity-100' : 'opacity-0'}`}>
                          {currentLine.imagExplanation}
                        </span>
                      </div>

                      <div className={`mt-5 flex gap-2 items-baseline transition-all duration-300 ${titleStage >= 3 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}>
                        <span className="narration-title text-[#8c4a4a] font-bold tracking-widest whitespace-nowrap">原因分析</span>
                        <span className="text-[#8c4a4a] font-bold">：</span>
                        <span className={`break-words transition-all duration-300 ${revealStage >= 3 ? 'opacity-100' : 'opacity-0'}`}>
                          {currentLine.studentSummary}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 引入阶段 */}
              {narr?.phase === 'intro' && currentPoem && (
                <div className="scroll-intro text-center animate-[fadeIn_0.8s_ease-out]">
                  <div className="mb-5 flex justify-center">
                    <PoetBadge
                      author={currentPoem.author}
                      imageSrc={poetPortraitSrc}
                      size={92}
                      className="shadow-[0_16px_30px_rgba(42,31,23,0.18)]"
                    />
                  </div>
                  <div className="narration-title text-3xl font-bold text-[#2d3c39] mb-2">《{currentPoem.title}》</div>
                  <div className="narration-title text-base text-[#617670] mb-5">{currentPoem.author}</div>
                  {currentPoem.lines.map((ln, i) => (
                    <div key={i} className="narration-body text-lg text-[#435753] leading-loose tracking-[0.12em]">{ln.text}</div>
                  ))}
                </div>
              )}

              {/* 全诗结论 */}
              {(narr?.phase === 'product' || (narr?.phase === 'idle' && elapsed > 0)) && currentPoem?.productConclusion && (
                <div className="scroll-summary w-[85%] flex flex-col items-center text-center animate-[fadeIn_0.5s_ease-out]">
                  <div className="mb-5 flex flex-col items-center gap-3">
                    <PoetBadge
                      author={currentPoem.author}
                      imageSrc={poetPortraitSrc}
                      size={80}
                      className="shadow-[0_12px_26px_rgba(42,31,23,0.16)]"
                    />
                    <div className="narration-title text-[16px] md:text-[18px] text-[#6b5240] tracking-[0.12em]">
                      {currentPoem.author}
                    </div>
                  </div>
                  <h3 className="narration-title text-2xl text-[#8c4a4a] mb-6 font-bold tracking-widest border-b-2 border-[#8c4a4a]/50 pb-3 px-6">
                    全诗升华
                  </h3>
                  <p className="narration-body text-xl text-[#2d3c39] leading-loose">{currentPoem?.productConclusion}</p>
                </div>
              )}

              {/* X键提示 */}
              {narr?.phase === 'line' && (
                <div className="absolute bottom-4 right-6 text-xs text-[#8d7561]/70 pointer-events-none">
                  按 X 键逐步揭示
                </div>
              )}
            </div>
          </div>
          {currentPoem && (
            <div
              className={`scroll-axis-legend scroll-axis-legend-dock absolute bottom-6 z-20 pointer-events-none transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${showAxisLegend ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}
              style={{ left: '104px' }}
            >
              <div className="flex flex-wrap items-start gap-2">
                {axisDefinitionItems.map((item, index) => (
                  <div
                    key={item.key}
                    className={`scroll-axis-note scroll-axis-note-compact transition-all duration-500 ${showAxisLegend ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-2'}`}
                    style={{ transitionDelay: showAxisLegend ? `${60 + index * 70}ms` : '0ms' }}
                  >
                    <span className={`scroll-axis-note-icon scroll-axis-note-icon-compact ${item.orientation === 'horizontal' ? 'is-horizontal' : 'is-vertical'}`}>
                      <span className="scroll-axis-note-dot" />
                    </span>
                    <div className="min-w-0">
                      <span className="scroll-axis-note-label">{item.title}</span>
                      <span className="scroll-axis-note-inline-text"> · {item.shortDescription}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 重新输入按钮（悬浮在卷轴右上角外侧） */}
        {!isIdle && (
          <button
            onClick={clearPoem}
            className="scroll-reset absolute top-0 right-10 z-40 px-3 py-1.5 text-xs rounded-b-[8px] border border-t-0 border-[#cda982]/28 bg-[rgba(248,238,224,0.92)] text-[#6a523f] hover:bg-[rgba(243,231,214,0.98)] hover:text-[#4d392b] transition-colors shadow-[0_10px_20px_rgba(42,29,20,0.14)]"
          >
            重新输入
          </button>
        )}

        {/* 右木轴 */}
        <div
          className="scroll-rod scroll-rod-right absolute inset-y-0 z-40 transition-[left] duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ left: `${rightRodLeft}px`, width: `${rodWidth}px` }}
        >
          <div className="scroll-rod-ink scroll-rod-ink-right" />
          <div className="scroll-rod-collar scroll-rod-collar-right" />
          <div className="scroll-rod-cap scroll-rod-cap-top">
            <span className="scroll-rod-cap-tier scroll-rod-cap-tier-base" />
            <span className="scroll-rod-cap-tier scroll-rod-cap-tier-mid" />
            <span className="scroll-rod-cap-tier scroll-rod-cap-tier-neck" />
            <span className="scroll-rod-cap-tier scroll-rod-cap-tier-finial" />
          </div>
          <div className="scroll-rod-cap scroll-rod-cap-bottom">
            <span className="scroll-rod-cap-tier scroll-rod-cap-tier-base" />
            <span className="scroll-rod-cap-tier scroll-rod-cap-tier-mid" />
            <span className="scroll-rod-cap-tier scroll-rod-cap-tier-neck" />
            <span className="scroll-rod-cap-tier scroll-rod-cap-tier-finial" />
          </div>
        </div>
      </div>
    </div>
  )
}
