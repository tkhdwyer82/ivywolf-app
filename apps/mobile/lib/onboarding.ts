// apps/mobile/lib/onboarding.ts
// First run (Figma 2435:2, section ONBOARDING 3282:3381): intro video (P0) → sign in (P1) → how will you use Ivy (P2)
// → three quick yeses (P3) → dream gate (D0/D1) → sealed (D2) → Home. Each step is shown once.
// The gate (Figma "THE GATE · weak dreams", 3523:3438): a dream that isn't one ("Eat a waffle for dinner") closes the
// door for 10 min, then 30 min, 1 h, 1 day, 2 days, and at most 7 days; a real one opens the portal (D2a) and seals (D2).
// Which is which is judged on the phone for now (judgeDream); a model judgement can replace it later.
// What she chose and the dream she wrote are kept on the phone (a small JSON file in the app's documents), like the
// direction of the day: nothing here is written to the database yet. Sending the dream back in a year needs a server
// job and a table — a production schema change Tim decides on separately.
// app/_layout.tsx reads this store before it draws a route, so the guards never flash the wrong screen.

import { useSyncExternalStore } from 'react'
import { File, Paths } from 'expo-file-system'

export type UseMode = 'creator' | 'pro'

export interface Dream {
  text: string
  sealedAt: string
  /** When Ivy sends it back: a year after it was sealed. */
  deliverAt: string
}

export interface Gate {
  /** How many times the door has closed on a weak dream. */
  weakCount: number
  /** While set and in the future, the door is closed. */
  lockedUntil: string | null
}

export interface OnboardingState {
  introSeen: boolean
  completed: boolean
  use: UseMode | null
  permissionsSeen: boolean
  dream: Dream | null
  gate: Gate
}

export const EMPTY: OnboardingState = {
  introSeen: false,
  completed: false,
  use: null,
  permissionsSeen: false,
  dream: null,
  gate: { weakCount: 0, lockedUntil: null },
}

/** The dream gate's limits: something real, and short enough to read back in a year. */
export const DREAM_MIN = 3
export const DREAM_MAX = 280
export const DREAM_DAYS = 365

export const canSeal = (text: string) => text.trim().length >= DREAM_MIN && text.trim().length <= DREAM_MAX

/** The day Ivy sends the dream back: 365 days after it was sealed, same time of day. */
export function deliverAt(sealedAt: Date, days = DREAM_DAYS): Date {
  return new Date(sealedAt.getTime() + days * 86_400_000)
}

// ── The gate ───────────────────────────────────────────────────────────────────────────────────────────────

/** Door closures in minutes: 10 min → 30 min → 1 h → 1 day → 2 days → 7 days (the most it ever closes for). */
export const LOCK_MINUTES = [10, 30, 60, 1440, 2880, 10080] as const

export const lockMinutes = (weakCount: number) => LOCK_MINUTES[Math.min(Math.max(weakCount, 1), LOCK_MINUTES.length) - 1]

// Everyday wants — food, shopping, chores, tonight's plans — that aren't a dream for the year ahead.
const EVERYDAY =
  /\b(eat|eating|ate|dinner|lunch|breakfast|brunch|snack|waffles?|pizza|burger|takeaway|coffee|beer|wine|drink|buy|buying|order|shop|shopping|sneakers|shoes|outfit|watch|netflix|tv|movie|sleep|nap|shower|laundry|clean|tidy|dishes|groceries|tonight|today|tomorrow|this weekend|lol|idk|nothing|whatever|test|asdf)\b/i
// Words that point at a life a year from now — goals, ventures, work she'd be proud of.
const MEANING =
  /\b(build|start|open|launch|found|create|make|write|record|publish|become|learn|master|grow|scale|own|move|travel|live|help|change|career|business|company|studio|brand|book|album|film|family|home|house|freedom|health|healthy|fit|run|marathon|year|life|future|dream|proud|independent|full[- ]time|quit|kickstarter|crowdfund\w*|fund(ed|ing)?|raise|investors?|startup|product|app|ship|sell out|customers?|followers|audience|community|exhibition|gallery|show|tour|degree|retire|debt[- ]free|million|\d+k)\b/i

/** Keyboard mashing or a word with no vowels: not words at all. */
const gibberish = (words: string[]) =>
  words.every((w) => /(.)\1{3,}/.test(w) || (w.length >= 4 && !/[aeiouy]/i.test(w)))

/**
 * A strong dream says something about the year ahead; a weak one is an everyday want, a joke or a few letters.
 * Leans generous: a short real goal ("Kickstarter for IVY") passes; the door only closes on the obvious.
 */
export function judgeDream(text: string): 'strong' | 'weak' {
  const clean = text.trim()
  const words = clean.split(/\s+/).filter(Boolean)
  if (words.length < 2 || gibberish(words)) return 'weak'
  const meaning = MEANING.test(clean)
  const everyday = EVERYDAY.test(clean)
  if (meaning) return 'strong'
  if (everyday) return 'weak'
  return words.length >= 4 ? 'strong' : 'weak'
}

export function closeDoor(state: OnboardingState, now = new Date()): OnboardingState {
  const weakCount = state.gate.weakCount + 1
  const lockedUntil = new Date(now.getTime() + lockMinutes(weakCount) * 60_000).toISOString()
  return { ...state, gate: { weakCount, lockedUntil } }
}

/** Milliseconds until the door opens again, or 0 when it's open. */
export function msUntilOpen(state: OnboardingState, now = new Date()): number {
  if (!state.gate.lockedUntil) return 0
  return Math.max(0, new Date(state.gate.lockedUntil).getTime() - now.getTime())
}

/** The lock clock: "09:59" under an hour, "1:00:00" under a day, then "2d 3h". */
export function clock(ms: number): string {
  const s = Math.ceil(ms / 1000)
  const two = (n: number) => String(n).padStart(2, '0')
  if (s < 3600) return `${two(Math.floor(s / 60))}:${two(s % 60)}`
  if (s < 86400) return `${Math.floor(s / 3600)}:${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}`
  return `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h`
}

export function sealDream(state: OnboardingState, text: string, now = new Date()): OnboardingState {
  const clean = text.trim().slice(0, DREAM_MAX)
  return { ...state, dream: { text: clean, sealedAt: now.toISOString(), deliverAt: deliverAt(now).toISOString() } }
}

/** Reads a stored file defensively: anything missing or the wrong shape falls back to the first-run state. */
export function parseState(raw: string | null): OnboardingState {
  if (!raw) return EMPTY
  try {
    const v = JSON.parse(raw) as Partial<OnboardingState>
    const g = (v.gate ?? {}) as Partial<Gate>
    return {
      introSeen: v.introSeen === true,
      completed: v.completed === true,
      use: v.use === 'creator' || v.use === 'pro' ? v.use : null,
      permissionsSeen: v.permissionsSeen === true,
      gate: {
        weakCount: typeof g.weakCount === 'number' && g.weakCount > 0 ? Math.floor(g.weakCount) : 0,
        lockedUntil: typeof g.lockedUntil === 'string' && !Number.isNaN(Date.parse(g.lockedUntil)) ? g.lockedUntil : null,
      },
      dream:
        v.dream && typeof v.dream.text === 'string' && typeof v.dream.sealedAt === 'string' && typeof v.dream.deliverAt === 'string'
          ? v.dream
          : null,
    }
  } catch {
    return EMPTY
  }
}

// ── The store ──────────────────────────────────────────────────────────────────────────────────────────────────

const stateFile = () => new File(Paths.document, 'onboarding.json')

let current: OnboardingState = EMPTY
let loaded = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export async function loadOnboarding(): Promise<void> {
  if (loaded) return
  try {
    const f = stateFile()
    current = parseState(f.exists ? await f.text() : null)
  } catch {
    current = EMPTY
  }
  loaded = true
  emit()
}

function save(next: OnboardingState) {
  current = next
  emit()
  try {
    const f = stateFile()
    if (!f.exists) f.create()
    f.write(JSON.stringify(next))
  } catch {
    // Not remembered: the worst case is seeing a first-run screen again.
  }
}

export const markIntroSeen = () => save({ ...current, introSeen: true })
export const chooseUse = (use: UseMode) => save({ ...current, use })
export const markPermissionsSeen = () => save({ ...current, permissionsSeen: true })
export const closeTheDoor = () => save(closeDoor(current))
export const getOnboarding = () => current
export const saveDream = (text: string) => save(sealDream(current, text))
export const completeOnboarding = () => save({ ...current, introSeen: true, completed: true })
/** Testing only (ivywolf://reset-onboarding): every first-run screen shows again. */
export const resetOnboarding = () => save(EMPTY)

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** The onboarding state, and whether it has been read from the phone yet. */
export function useOnboarding(): { loaded: boolean; state: OnboardingState } {
  const state = useSyncExternalStore(subscribe, () => current)
  const isLoaded = useSyncExternalStore(subscribe, () => loaded)
  return { loaded: isLoaded, state }
}
