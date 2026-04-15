import { usePlayerStore } from '../store/playerStore'

export function Header() {
  const mode = usePlayerStore(s => s.mode)
  const currentPoem = usePlayerStore(s => s.currentPoem)
  const clearPoem = usePlayerStore(s => s.clearPoem)

  const subtitle = mode === 'idle'
    ? '输入任意古诗，AI 分析情绪轨迹'
    : `《${currentPoem?.title}》· ${currentPoem?.author} · 动态轨迹播放中`

  return (
    <header className="flex items-center justify-between px-3 md:px-6 py-3 border-b border-[#bfcfca]/75 bg-[linear-gradient(180deg,rgba(236,245,241,0.93),rgba(227,238,234,0.88))] backdrop-blur-sm gap-2 md:gap-3">
      {/* Title */}
      <div className="flex items-center gap-2.5 md:gap-3 min-w-0">
        <div className="w-8 h-8 rounded-md bg-[linear-gradient(145deg,#6f8f88,#4b6c75)] flex items-center justify-center shadow-[inset_0_1px_3px_rgba(255,255,255,0.35)] shrink-0">
          <span className="text-[#edf5f2] text-sm font-bold" style={{ fontFamily: 'serif' }}>诗</span>
        </div>
        <div className="min-w-0">
          <div
            className="text-base md:text-lg font-bold text-[#2d3c39] leading-tight truncate tracking-[0.06em]"
            style={{ fontFamily: "'SimSun', '宋体', 'STSong', 'Songti SC', 'Noto Serif SC', serif" }}
          >
            古诗情绪轨迹分析平台
          </div>
          <div
            className="text-[11px] md:text-xs text-[#617670] leading-tight tracking-wide truncate"
            style={{ fontFamily: "'SimSun', '宋体', 'STSong', 'Songti SC', 'Noto Serif SC', serif" }}
          >
            {subtitle}
          </div>
        </div>
      </div>

      {/* Right: clear button when poem loaded */}
      {mode === 'dynamic' && (
        <button
          onClick={clearPoem}
          className="flex-none px-3 py-1.5 text-xs rounded-md border border-[#c6d7d1] bg-[#f2f8f6]/85 text-[#4a615b] hover:bg-[#e6f0ec] hover:text-[#2d3c39] transition-colors"
        >
          重新输入
        </button>
      )}

      <div className="hidden xl:flex items-center gap-2 text-[10px] text-[#607570] shrink-0">
        <span className="ornament-dot" />
      </div>
    </header>
  )
}
