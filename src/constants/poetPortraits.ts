import liuYuxiImage from '../asset/image/刘禹锡.png'
import wangChanglingImage from '../asset/image/王昌龄.png'

const KNOWN_POET_PORTRAITS: Record<string, string> = {
  刘禹锡: liuYuxiImage,
  王昌龄: wangChanglingImage,
}

export function normalizePoetAuthor(author: string): string {
  return author.replace(/[·•・]/g, '').replace(/\s+/g, '').trim()
}

export function getPoetPortraitUrl(author: string): string | null {
  return KNOWN_POET_PORTRAITS[normalizePoetAuthor(author)] ?? null
}

export function getKnownPoetPortraitEntries(): Array<[string, string]> {
  return Object.entries(KNOWN_POET_PORTRAITS)
}
