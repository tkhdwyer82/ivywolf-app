// apps/web/app/api/goal-map/route.ts
// The goal map's plan (Figma G1 → G1g): POST { goal, summit: YYYY-MM-DD, today: YYYY-MM-DD } → { islands } — five
// islands of dated steps drafted by Claude (packages/pipeline/goalMap.ts). Nothing is stored: the phone keeps the map.
// The phone falls back to its own starter plan when this fails, so an error here never blocks her.

import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { draftGoalMap } from '@ivywolf/pipeline'
import { allow } from '@/lib/rateLimit'

export const runtime = 'nodejs'
export const maxDuration = 60

const DAY = /^\d{4}-\d{2}-\d{2}$/

export async function POST(req: Request) {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!allow(`goal-map:${userId}`, 5)) return NextResponse.json({ error: 'Too many requests' }, { status: 429, headers: { 'Retry-After': '60' } })

  const body = (await req.json().catch(() => null)) as { goal?: unknown; summit?: unknown; today?: unknown } | null
  const goal = typeof body?.goal === 'string' ? body.goal.trim().slice(0, 280) : ''
  const summit = typeof body?.summit === 'string' && DAY.test(body.summit) ? body.summit : null
  const today = typeof body?.today === 'string' && DAY.test(body.today) ? body.today : new Date().toISOString().slice(0, 10)
  if (goal.length < 3 || !summit || summit <= today) return NextResponse.json({ error: 'Tell Ivy the goal and a day after today' }, { status: 400 })

  try {
    return NextResponse.json(await draftGoalMap({ goal, summit, today }))
  } catch (err) {
    console.error(`[goal-map] ${err instanceof Error ? err.message : err}`)
    return NextResponse.json({ error: 'Ivy couldn’t draw the map — try again' }, { status: 500 })
  }
}
