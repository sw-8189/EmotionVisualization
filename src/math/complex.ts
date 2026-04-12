import { ComplexNum } from '../types/poem'

export class Complex {
  a: number
  b: number

  constructor(a: number, b: number) {
    this.a = a
    this.b = b
  }

  multiply(z: Complex): Complex {
    return new Complex(
      this.a * z.a - this.b * z.b,
      this.a * z.b + this.b * z.a
    )
  }

  modulus(): number {
    return Math.sqrt(this.a * this.a + this.b * this.b)
  }

  arg(): number {
    return Math.atan2(this.b, this.a)
  }

  argDeg(): number {
    return (this.arg() * 180) / Math.PI
  }

  toString(): string {
    const bAbs = Math.abs(this.b)
    const sign = this.b >= 0 ? '+' : '-'
    return `${this.a.toFixed(3)} ${sign} ${bAbs.toFixed(3)}i`
  }

  lerp(other: Complex, t: number): Complex {
    return new Complex(this.a + (other.a - this.a) * t, this.b + (other.b - this.b) * t)
  }

  static from(cn: ComplexNum): Complex {
    return new Complex(cn.a, cn.b)
  }

  static quadraticBezier(p0: Complex, p1: Complex, p2: Complex, t: number): Complex {
    const oneMinusT = 1 - t
    const a = oneMinusT * oneMinusT * p0.a + 2 * oneMinusT * t * p1.a + t * t * p2.a
    const b = oneMinusT * oneMinusT * p0.b + 2 * oneMinusT * t * p1.b + t * t * p2.b
    return new Complex(a, b)
  }
}
