// apps/mobile/lib/onboarding.ts
// First run (Figma 2435:2, section ONBOARDING 3282:3381): intro video (P0) → sign in (P1) → how will you use Ivy (P2)
// → three quick yeses (P3) → dream gate (D0/D1) → sealed (D2) → Home. Each step is shown once.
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

export interface OnboardingState {
  introSeen: boolean
  completed: boolean
  use: UseMode | null
  dream: Dream | null
}

export const EMPTY: OnboardingState = { introSeen: false, completed: false, use: null, dream: null }

/** The dream gate's limits: something real, and short enough to read back in a year. */
export const DREAM_MIN = 3
export const DREAM_MAX = 280
export const DREAM_DAYS = 365

export const canSeal = (text: string) => text.trim().length >= DREAM_MIN && text.trim().length <= DREAM_MAX

/** The day Ivy sends the dream back: 365 days after it was sealed, same time of day. */
export function deliverAt(sealedAt: Date, days = DREAM_DAYS): Date {
  return new Date(sealedAt.getTime() + days * 86_400_000)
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
    return {
      introSeen: v.introSeen === true,
      completed: v.completed === true,
      use: v.use === 'creator' || v.use === 'pro' ? v.use : null,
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
