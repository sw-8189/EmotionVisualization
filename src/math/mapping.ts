import { Complex } from './complex'


export interface CanvasLayout {
  width: number
  height: number
  centerX: number
  centerY: number
  scale: number
}

/** 第一象限布局：原点在左下，x∈[0,12], y∈[0,10] */
export function getLayout(width: number, height: number): CanvasLayout {
  const MARGIN = 60
  const H_DOMAIN = 12
  const V_DOMAIN = 10

  const scale = Math.min(
    (width - MARGIN * 2) / H_DOMAIN,
    (height - MARGIN * 2) / V_DOMAIN
  )

  return {
    width,
    height,
    centerX: MARGIN,
    centerY: height - MARGIN,
    scale,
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
