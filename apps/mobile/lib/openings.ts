// apps/mobile/lib/openings.ts
// The opening (Tim, 26 Dec: "a bit like the Netflix opening, but a new video on each opening, which leads to some
// meaning"). Every time the app opens — cold, or back after a while away — a short film plays full screen and one
// line types in over it, then Home. Films and lines take turns separately, so the pair is rarely the same twice.
// First run is different: the full intro (/intro) plays instead. Tap skips.
// The films are bundled for now (assets/openings/); a remote list so new ones arrive without a build comes later.

import { File, Paths } from 'expo-file-system'

export interface OpeningFilm {
  id: string
  source: number
}

/** Bundled films, 5–6 s each. Add a file and a line here to add one to the reel. */
export const FILMS: OpeningFilm[] = [
  { id: 'screen', source: require('@/assets/openings/screen.mp4') },
  { id: 'countdown', source: require('@/assets/openings/countdown.mp4') },
  { id: 'walk', source: require('@/assets/openings/walk.mp4') },
]

/** The meaning: one short line per opening, in turn. Edit freely. */
export const LINES = [
  'Think outside the screen.',
  'Your future self is listening.',
  'Say it before it fades.',
  'Step out of the loop.',
  'One idea can open the door.',
  'The map starts with a single line.',
]

/** Away this long, and coming back plays an opening again. */
export const AWAY_MS = 30 * 60_000

export interface OpeningState {
  film: number
  line: number
}

export const nextOpening = (s: OpeningState | null, films = FILMS.length, lines = LINES.length): OpeningState =>
  s ? { film: (s.film + 1) % films, line: (s.line + 1) % lines } : { film: 0, line: 0 }

export const awayLongEnough = (leftAt: number | null, now: number) => leftAt !== null && now - leftAt >= AWAY_MS

export function parseOpening(raw: string | null): OpeningState | null {
  try {
    const v = raw ? (JSON.parse(raw) as OpeningState) : null
    return v && Number.isInteger(v.film) && Number.isInteger(v.line) ? v : null
  } catch {
    return null
  }
}

const file = () => new File(Paths.document, 'opening.json')

/** Moves the reel on one and returns what to play now (and remembers it for next time). */
export async function takeNextOpening(): Promise<{ film: OpeningFilm; line: string }> {
  let prev: OpeningState | null = null
  try {
    const f = file()
    prev = parseOpening(f.exists ? await f.text() : null)
  } catch {}
  const next = nextOpening(prev)
  try {
    const f = file()
    if (!f.exists) f.create()
    f.write(JSON.stringify(next))
  } catch {}
  return { film: FILMS[next.film % FILMS.length], line: LINES[next.line % LINES.length] }
}
