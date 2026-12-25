// apps/mobile/lib/goalMapApi.ts
// Asks the web API for Claude's plan (POST /api/goal-map); anything but a clean answer within 25 s → the phone's
// starter plan, so "Build my map" always ends on a map.

import { fromDraft, isoDay, starterDraft, type GoalMap, type PlanDraft } from './goalMap'

const API_URL = process.env.EXPO_PUBLIC_API_URL
const TIMEOUT_MS = 25_000

export async function buildMap(goal: string, summit: string, token: string | null, now = new Date()): Promise<GoalMap> {
  if (API_URL && token) {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
    try {
      const res = await fetch(`${API_URL}/api/goal-map`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ goal, summit, today: isoDay(now) }),
        signal: ctrl.signal,
      })
      if (res.ok) {
        const draft = (await res.json()) as PlanDraft
        if (Array.isArray(draft?.islands) && draft.islands.length === 5) return fromDraft(goal, summit, draft, 'claude', now)
      }
    } catch {
      // Offline, slow, or the route isn't deployed yet: fall through to the starter plan.
    } finally {
      clearTimeout(timer)
    }
  }
  return fromDraft(goal, summit, starterDraft(summit, now), 'starter', now)
}
