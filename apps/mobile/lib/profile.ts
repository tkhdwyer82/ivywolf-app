// apps/mobile/lib/profile.ts
// Words on the Profile screen (app/profile.tsx, Figma F5 / F5c), kept pure so they can be tested.

import type { UseMode } from './onboarding'

export const MODE_LABEL: Record<UseMode, string> = { pro: 'Pro', creator: 'Pro + Creator' }

/** The line under the switch: what the chosen mode shows. */
export const MODE_LINE: Record<UseMode, string> = {
  pro: 'Work suggestions and your board',
  creator: 'Adds inspiration, Recreate and Pro Collab',
}

/** "@timdwyer": her Clerk username, else the part of her email before the @. */
export function handleOf(username: string | null | undefined, email: string | null | undefined): string {
  const raw = (username || (email ? email.split('@')[0] : '') || '').trim()
  return raw ? `@${raw}` : ''
}

/** "18 notes this week · 6 folders", singular where it should be. */
export function weekLine(notes: number, projects: number): string {
  const n = `${notes} ${notes === 1 ? 'note' : 'notes'} this week`
  const p = `${projects} ${projects === 1 ? 'folder' : 'folders'}`
  return `${n} · ${p}`
}
