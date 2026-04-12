import { useEffect, useState } from 'react'
import { usePlayerStore } from '../store/playerStore'
import { getTimelineMilestones } from '../animation/timeline'

const PlayIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <polygon points="5,3 19,12 5,21" />
  </svg>
)
const PauseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <rect x="6" y="4" width="4" height="16" rx="1" />
    <rect x="14" y="4" width="4" height="16" rx="1" />
  </svg>
)
const ReplayIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z" />
  </svg>
)

function formatTime(s: number) {
  const m = Math.floor(s / 60)
  const sec = Math.floor(s % 60)
  return `${m}:${sec.toString().padStart(2, '0')}`
}

function SegmentMarkers({ total, poem }: { total: number; poem: import('../types/poem').PoemData }) {
  const milestones = getTimelineMilestones(poem)
  return (
    <div className="absolute -top-4 left-0 right-0 pointer-events-none">
      {milestones.map((m, i) => {
        const pct = (m.t / total) * 100
        return (
          <div key={i} className="absolute -translate-x-1/2 flex flex-col items-center" style={{ left: `${pct}%` }}>
            <div className="w-px h-2 bg-[#d2bfa7]" />
            <span className="text-[9px] text-[#9a8773] whitespace-nowrap">{m.label}</span>
          </div>
        )
      })}
    </div>
  )
}

export function FooterControls() {
  const mode = usePlayerStore(s => s.mode)
  const currentPoem = usePlayerStore(s => s.currentPoem)
  const isPlaying = usePlayerStore(s => s.isPlaying)
  const speed = usePlayerStore(s => s.speed)
  const elapsed = usePlayerStore(s => s.elapsed)
  const totalDuration = usePlayerStore(s => s.totalDuration)
  const togglePlay = usePlayerStore(s => s.togglePlay)
  const setSpeed = usePlayerStore(s => s.setSpeed)
  const seekTo = usePlayerStore(s => s.seekTo)
  const reset = usePlayerStore(s => s.reset)

  const [isFullscreen, setIsFullscreen] = useState(false)
  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const disabled = mode === 'idle' || !currentPoem
  const progress = totalDuration > 0 ? Math.min(elapsed / totalDuration, 1) : 0
  const ended = totalDuration > 0 && elapsed >= totalDuration - 0.05
  const speedOptions: (1 | 1.5 | 2)[] = [1, 1.5, 2]

  if (isFullscreen) return null

  return (
    <footer className="footer-controls bg-[linear-gradient(180deg,rgba(246,238,228,0.94),rgba(238,228,216,0.92))] border-t border-[rgba(136,109,82,0.18)] px-4 md:px-6 py-3 backdrop-blur-sm">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-xs text-[#607570] font-medium">播放控制</span>
      </div>

      <div className="flex items-center gap-2 md:gap-4 flex-wrap md:flex-nowrap">
        {/* Play / Replay */}
        <button
          onClick={ended ? reset : togglePlay}
          disabled={disabled}
          className="play-button flex-none w-9 h-9 rounded-full bg-[#7f5b42] hover:bg-[#6f4e38] disabled:opacity-40 text-[#fff8f1] flex items-center justify-center shadow-[0_6px_14px_rgba(43,29,20,0.22)] transition-colors duration-150"
          title={ended ? '重播' : isPlaying ? '暂停' : '播放'}
        >
          {ended ? <ReplayIcon /> : isPlaying ? <PauseIcon /> : <PlayIcon />}
        </button>

        {/* Time */}
        <div className="flex-none text-xs text-[var(--ink-soft)] tabular-nums w-24">
          {disabled ? '--:-- / --:--' : `${formatTime(elapsed)} / ${formatTime(totalDuration)}`}
        </div>

        {/* Progress bar */}
        <div className="flex-1 relative mt-2 md:mt-3 min-w-[180px]">
          {!disabled && currentPoem && (
            <SegmentMarkers total={totalDuration} poem={currentPoem} />
          )}
          <input
            type="range"
            min={0}
            max={totalDuration || 1}
            step={0.1}
            value={elapsed}
            disabled={disabled}
            onChange={e => seekTo(Number(e.target.value))}
            className="timeline-range w-full h-1.5 appearance-none rounded-full cursor-pointer accent-[#8a6246] disabled:opacity-40"
            style={{
              background: `linear-gradient(to right, #8a6246 ${progress * 100}%, #d8c8b6 ${progress * 100}%)`,
            }}
          />
        </div>

        {/* Speed */}
        <div className="flex-none flex items-center gap-1">
          {speedOptions.map(s => (
            <button
              key={s}
              onClick={() => setSpeed(s)}
              disabled={disabled}
              className={`speed-pill px-2 py-1 rounded-[8px] text-xs font-medium transition-colors duration-150 disabled:opacity-40 ${speed === s ? 'bg-[rgba(138,98,70,0.12)] text-[#6a4e39]' : 'text-[var(--ink-soft)] hover:text-[#6a4e39]'}`}
            >
              {s}×
            </button>
          ))}
        </div>

        {/* Reset */}
        <button
          onClick={reset}
          disabled={disabled}
          className="reset-button flex-none w-7 h-7 rounded-[8px] flex items-center justify-center text-[var(--ink-soft)] hover:text-[#6a4e39] hover:bg-[rgba(138,98,70,0.08)] transition-colors disabled:opacity-40"
          title="重置"
        >
          <ReplayIcon />
        </button>
      </div>
    </footer>
  )
}
