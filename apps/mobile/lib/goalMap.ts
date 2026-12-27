// apps/mobile/lib/goalMap.ts
// The goal map (Figma ▶ GOAL JOURNEY 3114:2917): one goal — her mountain — broken into five islands, each a milestone
// with a few steps, each step a few ticks. Hut Island → Harbour → Waterfall → Lighthouse → The Summit. An island's
// scene unlocks when she arrives (every step before it done); the summit is the goal's day.
// Claude drafts the plan on the web API (POST /api/goal-map, packages/pipeline/goalMap.ts); when that can't be reached
// the phone builds the starter plan below, so the map always works. "A plan, not a promise."
// Kept on the phone (goal-map.json) for now, like onboarding — nothing in the database yet.

import { useSyncExternalStore } from 'react'
import { File, Paths } from 'expo-file-system'

export const ISLANDS = ['Hut Island', 'Harbour Island', 'Waterfall Island', 'Lighthouse Island', 'The Summit'] as const

export interface Tick {
  id: string
  title: string
  done: boolean
}
export interface Step {
  id: string
  title: string
  ticks: Tick[]
}
export interface Island {
  name: (typeof ISLANDS)[number]
  /** The milestone, e.g. "Design the Ivy note taker". */
  title: string
  /** YYYY-MM-DD */
  due: string
  steps: Step[]
}
export interface GoalMap {
  goal: string
  /** YYYY-MM-DD: the summit's day. */
  summit: string
  createdAt: string
  /** 'claude' when the web API drafted it, 'starter' when the phone did. */
  source: 'claude' | 'starter'
  islands: Island[]
}

/** The shape the API returns (and the starter builds): titles only, no ids or ticks state. */
export interface PlanDraft {
  islands: { title: string; due: string; steps: { title: string; ticks: string[] }[] }[]
}

// ── Dates ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

const parseDay = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, (m ?? 1) - 1, d ?? 1)
}

export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)

/** Whole days from today to the day (0 = today, negative = past). */
export function daysUntil(day: string, now = new Date()): number {
  const a = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  return Math.round((parseDay(day).getTime() - a) / 86_400_000)
}

/** "Tue 2 Mar" */
export function shortDay(day: string): string {
  const d = parseDay(day)
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()]
  const mo = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]
  return `${wd} ${d.getDate()} ${mo}`
}

export const HORIZONS = [
  { label: '1 month', days: 30 },
  { label: '3 months', days: 90 },
  { label: '6 months', days: 182 },
  { label: '1 year', days: 365 },
] as const

// ── A date in her goal ("…by 1st March", "launch March 2", "end of April", "in 6 weeks") ──────────────────────────

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const MONTH = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)'
const monthIndex = (m: string) => MONTHS.indexOf(m.slice(0, 3).toLowerCase())

/** The day a goal names, as YYYY-MM-DD, always after today (a day already gone this year means next year); else null. */
export function goalDate(text: string, now = new Date()): string | null {
  const t = text.toLowerCase()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const future = (m: number, d: number, y?: number) => {
    let date = new Date(y ?? now.getFullYear(), m, d)
    if (date.getMonth() !== m) return null // 31 Feb and the like
    if (!y && date <= today) date = new Date(now.getFullYear() + 1, m, d)
    return date > today ? isoDay(date) : null
  }
  const year = (s?: string) => (s ? Number(s) : undefined)
  let r: RegExpExecArray | null
  // "1st March", "1 of March 2027"
  if ((r = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH}\\b(?:,?\\s+(\\d{4}))?`).exec(t))) return future(monthIndex(r[2]), Number(r[1]), year(r[3]))
  // "March 1st", "March 1, 2027"
  if ((r = new RegExp(`\\b${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s+(\\d{4}))?`).exec(t))) return future(monthIndex(r[1]), Number(r[2]), year(r[3]))
  // "in 6 weeks", "in 3 months", "in 10 days"
  if ((r = /\bin\s+(\d{1,3})\s+(day|week|month|year)s?\b/.exec(t))) {
    const n = Number(r[1])
    const d = r[2] === 'day' ? addDays(today, n) : r[2] === 'week' ? addDays(today, n * 7) : r[2] === 'month' ? new Date(today.getFullYear(), today.getMonth() + n, today.getDate()) : new Date(today.getFullYear() + n, today.getMonth(), today.getDate())
    return n > 0 ? isoDay(d) : null
  }
  // "by March", "end of March", "in April 2027": the month's last day
  if ((r = new RegExp(`\\b(?:by|before|end of|in|until)\\s+${MONTH}\\b(?:\\s+(\\d{4}))?`).exec(t))) {
    const m = monthIndex(r[1])
    const y = year(r[2])
    let last = new Date(y ?? now.getFullYear(), m + 1, 0)
    if (!y && last <= today) last = new Date(now.getFullYear() + 1, m + 1, 0)
    return last > today ? isoDay(last) : null
  }
  return null
}

// ── Plans ──────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Spread five island due dates evenly from today to the summit; the last is the summit itself. */
export function islandDates(summit: string, now = new Date()): string[] {
  const total = Math.max(5, daysUntil(summit, now))
  return ISLANDS.map((_, i) => (i === ISLANDS.length - 1 ? summit : isoDay(addDays(now, Math.round((total * (i + 1)) / ISLANDS.length)))))
}

const STARTER: { title: string; steps: [string, string[]][] }[] = [
  {
    title: 'Shape the idea',
    steps: [
      ['Say the goal in one line', ['Record a voice note about it']],
      ['Voice notes → a brief', ['Turn your notes into a one-page brief']],
      ['Choose who helps', ['List three people who could help', 'Pick one']],
      ['Get first quotes', ['Ask for two quotes']],
      ['Leave the island', ['Sign off the brief']],
    ],
  },
  {
    title: 'Get the first version made',
    steps: [
      ['Lock the plan', ['Agree scope and dates']],
      ['First version in hand', ['Receive it', 'Try it for a week']],
      ['Fix what isn’t right', ['List the changes', 'Send them back']],
      ['Leave the island', ['Approve the version you’ll show']],
    ],
  },
  {
    title: 'Tell the story',
    steps: [
      ['Write the story', ['Why it exists, in five lines']],
      ['Photos and film', ['Plan the shots', 'Shoot them']],
      ['Share the first look', ['Post it where your people are']],
      ['Leave the island', ['Pick the hero image and film']],
    ],
  },
  {
    title: 'Build the crowd',
    steps: [
      ['Start the list', ['Put up a sign-up page']],
      ['Post every week', ['Plan four posts', 'Post them']],
      ['Ask people you know', ['Message twenty people']],
      ['Leave the island', ['Reach your list goal']],
    ],
  },
  {
    title: 'Reach the summit',
    steps: [
      ['Final check', ['Read everything once more']],
      ['Go live', ['Press the button']],
      ['Thank everyone', ['Send a thank-you to the list']],
    ],
  },
]

/** The phone's own plan when Claude can't be reached: the same five islands, generic steps, evenly dated. */
export function starterDraft(summit: string, now = new Date()): PlanDraft {
  const dates = islandDates(summit, now)
  return {
    islands: STARTER.map((isl, i) => ({
      title: i === STARTER.length - 1 ? 'Reach the summit' : isl.title,
      due: dates[i],
      steps: isl.steps.map(([title, ticks]) => ({ title, ticks })),
    })),
  }
}

/** A draft (from Claude or the starter) made into her map: ids, nothing ticked, exactly five islands. */
export function fromDraft(goal: string, summit: string, draft: PlanDraft, source: GoalMap['source'], now = new Date()): GoalMap {
  const fallback = starterDraft(summit, now).islands
  const islands = ISLANDS.map((name, i): Island => {
    const d = draft.islands[i] ?? fallback[i]
    const steps = (d.steps.length ? d.steps : fallback[i].steps).slice(0, 8)
    return {
      name,
      title: d.title.trim() || fallback[i].title,
      due: /^\d{4}-\d{2}-\d{2}$/.test(d.due) ? d.due : fallback[i].due,
      steps: steps.map((s, j) => ({
        id: `${i}.${j}`,
        title: s.title.trim(),
        ticks: (s.ticks.length ? s.ticks : [s.title]).slice(0, 6).map((t, k) => ({ id: `${i}.${j}.${k}`, title: t.trim(), done: false })),
      })),
    }
  })
  islands[4].due = summit
  return { goal: goal.trim(), summit, createdAt: now.toISOString(), source, islands }
}

// ── Progress ───────────────────────────────────────────────────────────────────────────────────────────────────────

export const stepDone = (s: Step) => s.ticks.every((t) => t.done)
export const ticksDone = (s: Step) => s.ticks.filter((t) => t.done).length
export const islandDone = (i: Island) => i.steps.every(stepDone)
export const stepsDone = (i: Island) => i.steps.filter(stepDone).length

/** Where she is: the first island with a step left (4 = the summit, also once everything is done). */
export function currentIsland(m: GoalMap): number {
  const i = m.islands.findIndex((isl) => !islandDone(isl))
  return i < 0 ? m.islands.length - 1 : i
}
export const unlocked = (m: GoalMap, i: number) => i <= currentIsland(m)
export const allSteps = (m: GoalMap) => m.islands.reduce((n, i) => n + i.steps.length, 0)
export const allStepsDone = (m: GoalMap) => m.islands.reduce((n, i) => n + stepsDone(i), 0)

export function toggleTick(m: GoalMap, island: number, step: number, tick: number): GoalMap {
  return {
    ...m,
    islands: m.islands.map((isl, i) =>
      i !== island
        ? isl
        : {
            ...isl,
            steps: isl.steps.map((s, j) =>
              j !== step ? s : { ...s, ticks: s.ticks.map((t, k) => (k === tick ? { ...t, done: !t.done } : t)) },
            ),
          },
    ),
  }
}

export function parseMap(raw: string | null): GoalMap | null {
  if (!raw) return null
  try {
    const v = JSON.parse(raw) as GoalMap
    return v && typeof v.goal === 'string' && Array.isArray(v.islands) && v.islands.length === ISLANDS.length ? v : null
  } catch {
    return null
  }
}

// ── The store ──────────────────────────────────────────────────────────────────────────────────────────────────────

const mapFile = () => new File(Paths.document, 'goal-map.json')
let current: GoalMap | null = null
let loaded = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export async function loadGoalMap(): Promise<void> {
  if (loaded) return
  try {
    const f = mapFile()
    current = parseMap(f.exists ? await f.text() : null)
  } catch {
    current = null
  }
  loaded = true
  emit()
}

export function saveGoalMap(next: GoalMap | null) {
  current = next
  emit()
  try {
    const f = mapFile()
    if (!next) {
      if (f.exists) f.delete()
      return
    }
    if (!f.exists) f.create()
    f.write(JSON.stringify(next))
  } catch {
    // Not remembered on the phone; the map still shows until the app closes.
  }
}

export const tick = (island: number, step: number, t: number) => current && saveGoalMap(toggleTick(current, island, step, t))

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useGoalMap(): { loaded: boolean; map: GoalMap | null } {
  const map = useSyncExternalStore(subscribe, () => current)
  const isLoaded = useSyncExternalStore(subscribe, () => loaded)
  return { loaded: isLoaded, map }
}
