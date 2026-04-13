/**
 * Canvas drawing utilities – ported from project-2.
 * Supports poet avatars, speech bubbles, curved connecting lines.
 */
import { getLayout, complexToCanvas, getControlPoint, clamp } from '../math/mapping'
import { Complex } from '../math/complex'
import { PoemData } from '../types/poem'
import { CanvasAnimState } from '../animation/timeline'

function removeTrailingPunctuation(text: string): string {
  return text.replace(/[，。！？；：、,.!?;:]$/, '')
}

function smoothstep(t: number) {
  const x = clamp(t, 0, 1)
  return x * x * (3 - 2 * x)
}

// ---- Image cache ----
const imageCache = new Map<string, HTMLImageElement>()

export function loadPoetImage(author: string, imageUrl: string): Promise<HTMLImageElement> {
  if (imageCache.has(author)) return Promise.resolve(imageCache.get(author)!)
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => { imageCache.set(author, img); resolve(img) }
    img.onerror = () => reject(new Error(`Failed to load image for ${author}`))
    img.src = imageUrl
  })
}

export function getPoetImage(author: string): HTMLImageElement | null {
  return imageCache.get(author) ?? null
}

// ---- Color Schemes ----
export interface ColorScheme {
  dot: string
  activeDot: string
  connectLine: string
  label: string
  prevLine: string
}

export const SCHEME_COOL: ColorScheme = {
  dot: '#30475e', activeDot: '#4c6a92', connectLine: '#6f859f', label: '#30475e', prevLine: '#b8c5d4',
}
export const SCHEME_WARM: ColorScheme = {
  dot: '#6b3e26', activeDot: '#a63d40', connectLine: '#b56147', label: '#6b3e26', prevLine: '#e2c29f',
}

// ---- Drawing primitives ----

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, opacity = 1) {
  ctx.save(); ctx.globalAlpha = opacity
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = color; ctx.fill()
  ctx.restore()
}

function drawPoetAvatar(
  ctx: CanvasRenderingContext2D, x: number, y: number,
  img: HTMLImageElement, size = 58, opacity = 1
) {
  ctx.save(); ctx.globalAlpha = opacity
  ctx.beginPath(); ctx.arc(x, y, size / 2, 0, Math.PI * 2); ctx.clip()
  ctx.drawImage(img, x - size / 2, y - size / 2, size, size)
  ctx.restore()
  ctx.save(); ctx.globalAlpha = opacity
  ctx.beginPath(); ctx.arc(x, y, size / 2, 0, Math.PI * 2)
  ctx.strokeStyle = '#4b625c'; ctx.lineWidth = 2; ctx.stroke()
  ctx.restore()
}

function drawPoetBadge(
  ctx: CanvasRenderingContext2D, x: number, y: number,
  author: string, size = 58, opacity = 1
) {
  const r = size / 2
  ctx.save(); ctx.globalAlpha = opacity
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = '#e7f5f1'; ctx.fill()
  ctx.strokeStyle = '#b8cdc6'; ctx.lineWidth = 2; ctx.stroke()
  const name = author.length > 2 ? author.slice(0, 2) : author
  ctx.fillStyle = '#2d3c39'
  ctx.font = `bold ${Math.round(r * 0.65)}px 'Noto Sans SC', sans-serif`
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillText(name, x, y)
  ctx.restore()
}

function glowPoetAvatar(
  ctx: CanvasRenderingContext2D, x: number, y: number,
  img: HTMLImageElement | null, author: string, color: string, size = 58, opacity = 1
) {
  ctx.save(); ctx.globalAlpha = opacity * 0.35
  const grd = ctx.createRadialGradient(x, y, size / 2, x, y, size / 2 + 18)
  grd.addColorStop(0, color); grd.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.beginPath(); ctx.arc(x, y, size / 2 + 18, 0, Math.PI * 2)
  ctx.fillStyle = grd; ctx.fill()
  ctx.restore()
  if (img) drawPoetAvatar(ctx, x, y, img, size, opacity)
  else drawPoetBadge(ctx, x, y, author, size, opacity)
}

function quadraticCurve(
  ctx: CanvasRenderingContext2D,
  p0x: number, p0y: number, p1x: number, p1y: number, p2x: number, p2y: number,
  color: string, width = 1.5, opacity = 1
) {
  ctx.save(); ctx.globalAlpha = opacity
  ctx.beginPath(); ctx.strokeStyle = color; ctx.lineWidth = width
  ctx.moveTo(p0x, p0y); ctx.quadraticCurveTo(p1x, p1y, p2x, p2y); ctx.stroke()
  ctx.restore()
}

// ---- Axes ----
export function drawAxes(ctx: CanvasRenderingContext2D, width: number, height: number, opacity: number, poem: PoemData) {
  const layout = getLayout(width, height, poem)
  const { centerX, centerY, scale, xMin, xMax, yMin, yMax } = layout
  ctx.save(); ctx.globalAlpha = opacity

  const axisColor = '#4b5550'
  ctx.strokeStyle = axisColor; ctx.lineWidth = 1.2

  const ar = 7
  const xAxisStart = centerX + xMin * scale
  const xAxisEnd = centerX + xMax * scale
  const yAxisStart = centerY - yMin * scale
  const yAxisEnd = centerY - yMax * scale

  ctx.beginPath(); ctx.moveTo(xAxisStart, centerY); ctx.lineTo(xAxisEnd, centerY); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(centerX, yAxisStart); ctx.lineTo(centerX, yAxisEnd); ctx.stroke()

  const tickColor = '#7d877f'
  const labelColor = '#66716a'
  const tickLen = 4
  const majorTicks = [0, 0.5, 1]

  ctx.strokeStyle = tickColor
  ctx.lineWidth = 1
  ctx.fillStyle = labelColor
  ctx.font = "11px 'Noto Sans SC', sans-serif"

  for (const v of majorTicks) {
    const x = centerX + v * scale
    if (x >= xAxisStart - 0.5 && x <= xAxisEnd + 0.5) {
      ctx.beginPath(); ctx.moveTo(x, centerY - tickLen); ctx.lineTo(x, centerY + tickLen); ctx.stroke()
      ctx.textAlign = 'center'
      ctx.fillText(v.toFixed(v === 0 ? 0 : 1), x, centerY + 16)
    }

    const y = centerY - v * scale
    if (y >= yAxisEnd - 0.5 && y <= yAxisStart + 0.5) {
      ctx.beginPath(); ctx.moveTo(centerX - tickLen, y); ctx.lineTo(centerX + tickLen, y); ctx.stroke()
      if (v !== 0) {
        ctx.textAlign = 'right'
        ctx.fillText(v.toFixed(1), centerX - 8, y + 4)
      }
    }
  }

  ctx.beginPath()
  ctx.moveTo(xAxisEnd, centerY); ctx.lineTo(xAxisEnd - ar, centerY - ar * 0.5); ctx.lineTo(xAxisEnd - ar, centerY + ar * 0.5)
  ctx.closePath(); ctx.fillStyle = axisColor; ctx.fill()

  ctx.beginPath()
  ctx.moveTo(centerX, yAxisEnd); ctx.lineTo(centerX - ar * 0.5, yAxisEnd + ar); ctx.lineTo(centerX + ar * 0.5, yAxisEnd + ar)
  ctx.closePath(); ctx.fill()

  ctx.font = "14px 'Noto Serif SC', serif"
  ctx.fillStyle = axisColor
  ctx.textAlign = 'left'; ctx.fillText('眼前景物', xAxisEnd - 64, centerY - 8)
  ctx.textAlign = 'center'; ctx.fillText('内心情绪', centerX + 40, yAxisEnd + 16)
  ctx.textAlign = 'right'; ctx.fillText('原点', centerX - 6, centerY + 15)

  ctx.restore()
}

// ---- Speech Bubble ----
function drawSpeechBubble(
  ctx: CanvasRenderingContext2D, x: number, y: number,
  text: string, color: string, dx = 30, dy = -25
) {
  ctx.save()
  ctx.font = "500 20px 'Noto Sans SC', sans-serif"
  const textWidth = ctx.measureText(text).width
  const padding = 14
  const bw = textWidth + padding * 2
  const bh = 38
  const radius = 9
  const tailSize = 9

  const bx = x + dx
  const by = y + dy - bh

  ctx.fillStyle = '#fff'; ctx.strokeStyle = color; ctx.lineWidth = 1.5

  ctx.beginPath()
  ctx.moveTo(bx + radius, by)
  ctx.lineTo(bx + bw - radius, by)
  ctx.quadraticCurveTo(bx + bw, by, bx + bw, by + radius)
  ctx.lineTo(bx + bw, by + bh - radius)
  ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw - radius, by + bh)
  ctx.lineTo(bx + radius, by + bh)
  ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - radius)
  ctx.lineTo(bx, by + radius)
  ctx.quadraticCurveTo(bx, by, bx + radius, by)
  ctx.closePath(); ctx.fill(); ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(bx + 15, by + bh)
  ctx.lineTo(bx + 15 + tailSize, by + bh + tailSize)
  ctx.lineTo(bx + 15 - tailSize, by + bh + tailSize)
  ctx.closePath(); ctx.fill(); ctx.stroke()

  ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
  ctx.fillText(text, bx + padding, by + bh / 2)
  ctx.restore()
}

function getBubbleOffset(x: number, y: number, textWidth: number, canvasWidth: number) {
  const bw = textWidth + 58
  const dy = y < 80 ? 50 : -25
  if (x + 30 + bw <= canvasWidth - 5) return { dx: 30, dy }
  const dx = Math.max(5 - x, canvasWidth - 5 - bw - x)
  return { dx, dy }
}

// ---- Main render ----
export function renderFrame(
  ctx: CanvasRenderingContext2D,
  width: number, height: number,
  poem: PoemData,
  state: CanvasAnimState,
  scheme: ColorScheme = SCHEME_COOL,
  poetImage?: HTMLImageElement | null
) {
  ctx.clearRect(0, 0, width, height)

  const { axisOpacity, settledCount, activeLineIdx, subStep, dotPos, lineProgress, moveProgress, stepElapsed } = state
  const layout = getLayout(width, height, poem)
  const author = poem.author

  if (axisOpacity > 0) drawAxes(ctx, width, height, axisOpacity, poem)

  // Intro & first-line lead-in: avatar at origin
  const isIntroPhase = settledCount === 0 && activeLineIdx < 0
  if (isIntroPhase || (!isIntroPhase && activeLineIdx === 0 && stepElapsed < 2)) {
    const origin = complexToCanvas(0, 0, layout)
    if (poetImage) drawPoetAvatar(ctx, origin.x, origin.y, poetImage, 58, 1)
    else drawPoetBadge(ctx, origin.x, origin.y, author, 58, 1)
  }

  // Settled points + curves
  // placed[i] = { bx, by, bw } of the bubble drawn for line i
  const placed: { bx: number; by: number; bw: number }[] = []
  const BH = 38

  for (let i = 0; i < settledCount; i++) {
    const ln = poem.lines[i]
    const pos = complexToCanvas(ln.complex.a, ln.complex.b, layout)

    if (i > 0) {
      const prev = poem.lines[i - 1]
      const prevPos = complexToCanvas(prev.complex.a, prev.complex.b, layout)
      const p0 = Complex.from(prev.complex)
      const p2 = Complex.from(ln.complex)
      const p1 = getControlPoint(p0, p2)
      const p1Pos = complexToCanvas(p1.a, p1.b, layout)
      quadraticCurve(ctx, prevPos.x, prevPos.y, p1Pos.x, p1Pos.y, pos.x, pos.y, scheme.connectLine, 1.5)
    }

    if (poetImage) drawPoetAvatar(ctx, pos.x, pos.y, poetImage, 58, 1)
    else drawPoetBadge(ctx, pos.x, pos.y, author, 58, 1)

    const bubbleText = removeTrailingPunctuation(ln.text)
    ctx.font = "500 20px 'Noto Sans SC', sans-serif"
    const tw = ctx.measureText(bubbleText).width
    const bw = tw + 28
    const { dx } = getBubbleOffset(pos.x, pos.y, tw, width)
    let { dy } = getBubbleOffset(pos.x, pos.y, tw, width)

    // Push bubble upward until it no longer overlaps any previously placed bubble
    let bx = pos.x + dx
    let by = pos.y + dy - BH
    for (let pass = 0; pass < 10; pass++) {
      let moved = false
      for (const p of placed) {
        const xOverlap = bx < p.bx + p.bw && bx + bw > p.bx
        const yOverlap = by < p.by + BH && by + BH > p.by
        if (xOverlap && yOverlap) {
          by = p.by - BH - 5
          moved = true
        }
      }
      if (!moved) break
    }
    placed.push({ bx, by, bw })
    drawSpeechBubble(ctx, pos.x, pos.y, bubbleText, scheme.label, dx, by + BH - pos.y)
  }

  // Target point preview: typewriter + faint avatar
  if (activeLineIdx >= 0 && activeLineIdx < poem.lines.length && activeLineIdx >= settledCount && stepElapsed >= 2) {
    const revealElapsed = stepElapsed - 2
    const targetLine = poem.lines[activeLineIdx]
    const targetPos = complexToCanvas(targetLine.complex.a, targetLine.complex.b, layout)
    const leadT = smoothstep(revealElapsed / 1.2)

    const avatarT = smoothstep((leadT - 0.35) / 0.35)
    const avatarOpacity = 0.04 + avatarT * 0.32
    if (leadT > 0.001 && avatarOpacity > 0.001) {
      if (poetImage) drawPoetAvatar(ctx, targetPos.x, targetPos.y, poetImage, 58, avatarOpacity)
      else drawPoetBadge(ctx, targetPos.x, targetPos.y, author, 58, avatarOpacity)
    }

    const full = removeTrailingPunctuation(targetLine.text)
    const visibleChars = Math.max(0, Math.round(full.length * Math.min(1, leadT)))
    const bubbleText = visibleChars >= full.length ? full : full.slice(0, visibleChars)
    if (bubbleText && leadT > 0.001) {
      ctx.font = "500 20px 'Noto Sans SC', sans-serif"
      const tw = ctx.measureText(bubbleText).width
      const bwT = tw + 28
      const { dx } = getBubbleOffset(targetPos.x, targetPos.y, tw, width)
      let bxT = targetPos.x + dx
      let byT = targetPos.y + getBubbleOffset(targetPos.x, targetPos.y, tw, width).dy - BH
      for (let pass = 0; pass < 10; pass++) {
        let moved = false
        for (const p of placed) {
          if (bxT < p.bx + p.bw && bxT + bwT > p.bx && byT < p.by + BH && byT + BH > p.by) {
            byT = p.by - BH - 5
            moved = true
          }
        }
        if (!moved) break
      }
      drawSpeechBubble(ctx, targetPos.x, targetPos.y, bubbleText, scheme.label, dx, byT + BH - targetPos.y)
    }
  }

  // Moving avatar
  if (dotPos !== null && activeLineIdx >= 0 && stepElapsed >= 2) {
    const curr = complexToCanvas(dotPos.a, dotPos.b, layout)
    if (subStep === 'show' && lineProgress < 0.18) return

    if (activeLineIdx > 0 && subStep !== 'show') {
      const prevLine = poem.lines[activeLineIdx - 1]
      const prevPos = complexToCanvas(prevLine.complex.a, prevLine.complex.b, layout)
      const lineColor = moveProgress >= 1 ? scheme.connectLine : scheme.prevLine
      const p0 = Complex.from(prevLine.complex)
      const p2 = Complex.from(poem.lines[activeLineIdx].complex)
      const p1 = getControlPoint(p0, p2)
      const p1Pos = complexToCanvas(p1.a, p1.b, layout)
      const t = moveProgress
      const tempCx = prevPos.x + (p1Pos.x - prevPos.x) * t
      const tempCy = prevPos.y + (p1Pos.y - prevPos.y) * t
      quadraticCurve(ctx, prevPos.x, prevPos.y, tempCx, tempCy, curr.x, curr.y, lineColor, 1.4, 0.9)
    }

    glowPoetAvatar(ctx, curr.x, curr.y, poetImage ?? null, author, scheme.activeDot, 58, 1)
  }
}

// keep dot export for potential external use
export { dot }
