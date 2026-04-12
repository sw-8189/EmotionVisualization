import { create } from 'zustand'
import type { PoemData, PlayerMode } from '../types/poem'
import type { ApiResult } from '../types/poemAnalysis'
import { getDurationFromPoem } from '../animation/timeline'

export interface CurrentMeta {
  trajectoryType?: string
  overallSummary?: string
  raw?: ApiResult
}

interface PlayerState {
  mode: PlayerMode
  currentPoem: PoemData | null
  currentMeta: CurrentMeta | null

  isPlaying: boolean
  speed: 1 | 1.5 | 2
  elapsed: number
  totalDuration: number
  showSubtitle: boolean
  recordingLayout: boolean

  loadPoemAndPlay: (poem: PoemData, meta?: CurrentMeta) => void
  clearPoem: () => void
  play: () => void
  pause: () => void
  togglePlay: () => void
  setSpeed: (speed: 1 | 1.5 | 2) => void
  seekTo: (time: number) => void
  tick: (dt: number) => void
  reset: () => void
  toggleSubtitle: () => void
  toggleRecordingLayout: () => void
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  mode: 'idle',
  currentPoem: null,
  currentMeta: null,
  isPlaying: false,
  speed: 1,
  elapsed: 0,
  totalDuration: 0,
  showSubtitle: true,
  recordingLayout: false,

  loadPoemAndPlay: (poem, meta) => {
    set({
      currentPoem: poem,
      currentMeta: meta ?? null,
      mode: 'dynamic',
      elapsed: 0,
      totalDuration: getDurationFromPoem(poem),
      isPlaying: true,
    })
  },

  clearPoem: () => {
    set({ currentPoem: null, currentMeta: null, mode: 'idle', elapsed: 0, isPlaying: false, totalDuration: 0 })
  },

  play: () => set({ isPlaying: true }),
  pause: () => set({ isPlaying: false }),

  togglePlay: () => {
    const { elapsed, totalDuration } = get()
    if (elapsed >= totalDuration) {
      set({ elapsed: 0, isPlaying: true })
    } else {
      set(s => ({ isPlaying: !s.isPlaying }))
    }
  },

  setSpeed: (speed) => set({ speed }),

  seekTo: (time) => {
    const { totalDuration } = get()
    set({ elapsed: Math.max(0, Math.min(time, totalDuration)) })
  },

  tick: (dt) => {
    const { elapsed, totalDuration } = get()
    const next = elapsed + dt
    if (next >= totalDuration) {
      set({ elapsed: totalDuration, isPlaying: false })
    } else {
      set({ elapsed: next })
    }
  },

  reset: () => set({ elapsed: 0, isPlaying: false }),

  toggleSubtitle: () => set(s => ({ showSubtitle: !s.showSubtitle })),
  toggleRecordingLayout: () => set(s => ({ recordingLayout: !s.recordingLayout })),
}))
