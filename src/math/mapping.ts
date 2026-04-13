import { Complex } from './complex'
import type { PoemData } from '../types/poem'


export interface CanvasLayout {
  width: number
  height: number
  centerX: number
  centerY: number
  scale: number
  xMin: number
  xMax: number
  yMin: number
  yMax: number
}

/**
 * 动态坐标布局：按当前诗句复数取值自动缩放，确保轨迹与坐标轴相对位置一致。
 * 同时纳入原点，支持负情绪值展示。
 */
export function getLayout(width: number, height: number, poem?: PoemData): CanvasLayout {
  const MARGIN_X = 78
  const MARGIN_Y = 68

  const aValues = poem ? poem.lines.map(l => l.complex.a) : [0, 12]
  const bValues = poem ? poem.lines.map(l => l.complex.b) : [0, 10]

  let xMin = Math.min(0, ...aValues)
  let xMax = Math.max(0, ...aValues)
  let yMin = Math.min(0, ...bValues)
  let yMax = Math.max(0, ...bValues)

  const minSpanX = 2
  const minSpanY = 2
  if (xMax - xMin < minSpanX) {
    const c = (xMax + xMin) / 2
    xMin = c - minSpanX / 2
    xMax = c + minSpanX / 2
  }
  if (yMax - yMin < minSpanY) {
    const c = (yMax + yMin) / 2
    yMin = c - minSpanY / 2
    yMax = c + minSpanY / 2
  }

  const padX = (xMax - xMin) * 0.28
  const padY = (yMax - yMin) * 0.3
  xMin -= padX
  xMax += padX
  yMin -= padY
  yMax += padY

  const scale = Math.min(
    (width - MARGIN_X * 2) / (xMax - xMin),
    (height - MARGIN_Y * 2) / (yMax - yMin)
  )

  const centerX = MARGIN_X + (0 - xMin) * scale
  const centerY = MARGIN_Y + yMax * scale

  return {
    width,
    height,
    centerX,
    centerY,
    scale,
    xMin,
    xMax,
    yMin,
    yMax,
  }
}

export function complexToCanvas(
  a: number,
  b: number,
  layout: CanvasLayout
): { x: number; y: number } {
  return {
    x: layout.centerX + a * layout.scale,
    y: layout.centerY - b * layout.scale,
  }
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

export function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
}

export function easeOut(t: number): number {
  return 1 - Math.pow(1 - t, 3)
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val))
}

/** 计算二次贝塞尔曲线控制点（向外凸起） */
export function getControlPoint(p0: Complex, p2: Complex): Complex {
  const mid = p0.lerp(p2, 0.5)
  const vec = new Complex(p2.a - p0.a, p2.b - p0.b)

  const perp = new Complex(-vec.b, vec.a)
  const perpLength = perp.modulus()
  const normPerp = perpLength > 0
    ? new Complex(perp.a / perpLength, perp.b / perpLength)
    : new Complex(0, 0)

  const curveFactor = 0.4

  return new Complex(
    mid.a + normPerp.a * vec.modulus() * curveFactor,
    mid.b + normPerp.b * vec.modulus() * curveFactor
  )
}
