/**
 * Dynamic animation timeline - project-2 style.
 * Steps: intro + one 'line' per poem line.
 * CanvasAnimState matches project-2's richer fields.
 */

import { PoemData, SubStep } from '../types/poem'
import { easeInOut, clamp, getControlPoint } from '../math/mapping'
import { Complex } from '../math/complex'

const D_INTRO = 6.0
const D_LINE_DEFAULT = 12.0

// Rhythm ratios within each line step
const P_TYPE = 0.30      // 0 → 30%: typing at target (show phase)
const P_MOVE_END = 0.90  // 30% → 90%: move to target
                          // 90% → 100%: hold

interface TimelineStep {
  id: string
  type: 'intro' | 'line'
  startT: number
  endT: number
  lineIndex?: number
}

export function getDurationFromPoem(poem: PoemData): number {
  let total = D_INTRO
  for (const line of poem.lines) {
    total += line.duration ?? D_LINE_DEFAULT
  }
  return total
}

export function buildTimelineFromPoem(poem: PoemData): TimelineStep[] {
  const steps: TimelineStep[] = []
  let t = 0

  steps.push({ id: 'intro', type: 'intro', startT: t, endT: t + D_INTRO })
  t += D_INTRO

  poem.lines.forEach((line, i) => {
    const d = line.duration ?? D_LINE_DEFAULT
    steps.push({ id: `l${i}`, type: 'line', lineIndex: i, startT: t, endT: t + d })
    t += d
  })

  return steps
}

export function getTimelineMilestones(poem: PoemData): { t: number; label: string }[] {
  const timeline = buildTimelineFromPoem(poem)
  return timeline.map(step => ({
    t: step.startT,
    label: step.type === 'intro' ? '引入' : `第${(step.lineIndex ?? 0) + 1}句`,
  }))
}

// ---- Animation State ----
export interface CanvasAnimState {
  axisOpacity: number
  settledCount: number
  activeLineIdx: number
  subStep: SubStep
  dotPos: { a: number; b: number } | null
  lineProgress: number   // 0→1 during typing, then 1 (used for typewriter effect)
  moveProgress: number   // 0→1 during move phase (used for curve drawing)
  stepElapsed: number    // seconds elapsed since current step started
  showRealStep: boolean  // compat: always false
  paramsProgress: number // compat: always 0
  productProgress: number // compat: always 0
}

export interface NarrationState {
  phase: 'intro' | 'line' | 'params' | 'product' | 'idle'
  lineIdx: number
  subStep: SubStep
}

function findStep(timeline: TimelineStep[], elapsed: number): TimelineStep {
  const active = timeline.filter(s => elapsed >= s.startT && elapsed < s.endT)
  if (active.length > 0) return active[active.length - 1]
  if (elapsed >= timeline[timeline.length - 1].endT) return timeline[timeline.length - 1]
  return timeline[0]
}

export function getCanvasStateFromPoem(elapsed: number, poem: PoemData): CanvasAnimState {
  const timeline = buildTimelineFromPoem(poem)
  const step = findStep(timeline, elapsed)

  const introStep = timeline[0]
  const axisOpacity = clamp((elapsed - introStep.startT) / (introStep.endT - introStep.startT), 0, 1)

  let settledCount = 0
  for (let i = 0; i < poem.lines.length; i++) {
    const lineStep = timeline.find(s => s.type === 'line' && s.lineIndex === i)
    if (lineStep && elapsed >= lineStep.endT) settledCount = i + 1
  }

  let activeLineIdx = -1
  let subStep: SubStep = 'idle'
  let dotPos: { a: number; b: number } | null = null
  let lineProgress = 0
  let moveProgress = 0
  const stepElapsed = Math.max(0, elapsed - step.startT)

  if (step.type === 'line') {
    activeLineIdx = step.lineIndex!
    const line = poem.lines[activeLineIdx]
    const to = Complex.from(line.complex)
    const from = activeLineIdx === 0
      ? Complex.from({ a: 0, b: 0 })
      : Complex.from(poem.lines[activeLineIdx - 1].complex)

    const duration = step.endT - step.startT
    const progress = clamp((elapsed - step.startT) / duration, 0, 1)

    if (progress < P_TYPE) {
      subStep = 'show'
      dotPos = { a: from.a, b: from.b }
      lineProgress = progress / P_TYPE
      moveProgress = 0
    } else if (progress < P_MOVE_END) {
      const moveT = (progress - P_TYPE) / (P_MOVE_END - P_TYPE)
      subStep = moveT < 0.5 ? 'real' : 'imag'
      const easedT = easeInOut(moveT)

      if (poem.id === 'congjunxing') {
        // 从军行：直线移动（线性插值）
        dotPos = { a: from.a + (to.a - from.a) * easedT, b: from.b + (to.b - from.b) * easedT }
      } else {
        // 石头城：曲线移动（贝塞尔）
        const controlPoint = getControlPoint(from, to)
        const current = Complex.quadraticBezier(from, controlPoint, to, easedT)
        dotPos = { a: current.a, b: current.b }
      }
      lineProgress = 1
      moveProgress = easedT
    } else {
      subStep = 'synth'
      dotPos = { a: to.a, b: to.b }
      lineProgress = 1
      moveProgress = 1
    }
  }

  return {
    axisOpacity,
    settledCount,
    activeLineIdx,
    subStep,
    dotPos,
    lineProgress,
    moveProgress,
    stepElapsed,
    showRealStep: false,
    paramsProgress: 0,
    productProgress: 0,
  }
}

export function getNarrationStateFromPoem(elapsed: number, poem: PoemData): NarrationState {
  const timeline = buildTimelineFromPoem(poem)
  const step = findStep(timeline, elapsed)

  if (step.type === 'intro') return { phase: 'intro', lineIdx: -1, subStep: 'idle' }

  if (step.type === 'line') {
    const duration = step.endT - step.startT
    const progress = clamp((elapsed - step.startT) / duration, 0, 1)
    let subStep: SubStep = 'idle'
    if (progress < 0.2) subStep = 'show'
    else if (progress < 0.5) subStep = 'real'
    else if (progress < 0.8) subStep = 'imag'
    else subStep = 'synth'
    return { phase: 'line', lineIdx: step.lineIndex ?? 0, subStep }
  }

  return { phase: 'idle', lineIdx: -1, subStep: 'idle' }
}
