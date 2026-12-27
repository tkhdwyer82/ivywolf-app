// apps/mobile/lib/openings.ts
// The opening (Tim, 26 Dec): P0 — the computer-screen film with its Skip pill — plays every time the app opens
// (cold, or back after 30+ min away), "a bit like the Netflix opening", with a different computer-screen film each
// time once there are more. The first-ever open is the same screen (/intro), before sign-in.
// Films are bundled for now; a remote list so new ones arrive without a build comes later.

import { File, Paths } from 'expo-file-system'

/** Computer-screen films, taken in turn. Add a file to assets/onboarding/ and a line here to add one to the reel. */
export const FILMS: number[] = [
  require('@/assets/onboarding/intro.mp4'),
  require('@/assets/openings/screen-glitch.mp4'), // tv_glitch_v2
  require('@/assets/openings/screen-pixel.mp4'), // ivy-intro-pixel-countdown
  require('@/assets/openings/screen-final.mp4'), // Final_Intro
]

/** Away this long, and coming back plays the opening again. */
export const AWAY_MS = 30 * 60_000

export const nextFilm = (prev: number | null, films = FILMS.length) => (prev === null ? 0 : (prev + 1) % films)

export const awayLongEnough = (leftAt: number | null, now: number) => leftAt !== null && now - leftAt >= AWAY_MS

export function parseOpening(raw: string | null): number | null {
  try {
    const v = raw ? (JSON.parse(raw) as { film?: unknown }) : null
    return v && Number.isInteger(v.film) ? (v.film as number) : null
  } catch {
    return null
  }
}

const file = () => new File(Paths.document, 'opening.json')

/** Moves the reel on one and returns the film to play now (and remembers it for next time). */
export async function takeNextFilm(): Promise<number> {
  let prev: number | null = null
  try {
    const f = file()
    prev = parseOpening(f.exists ? await f.text() : null)
  } catch {}
  const film = nextFilm(prev)
  try {
    const f = file()
    if (!f.exists) f.create()
    f.write(JSON.stringify({ film }))
  } catch {}
  return FILMS[film % FILMS.length]
}
