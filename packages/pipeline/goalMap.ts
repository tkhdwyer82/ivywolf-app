// packages/pipeline/goalMap.ts
// The goal map's plan (apps/mobile lib/goalMap.ts, Figma ▶ GOAL JOURNEY 3114:2917): her goal and summit day in,
// five islands of dated steps out. Prompt: prompts/goal_map_v1.md. Only her goal sentence and dates are sent.

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import { z } from 'zod'

export const GOAL_MAP_MODEL = 'claude-sonnet-5-5'
const PROMPT = new URL('./prompts/goal_map_v1.md', import.meta.url)

export const GoalMapDraft = z.object({
  islands: z
    .array(
      z.object({
        title: z.string(),
        due: z.string(),
        steps: z.array(z.object({ title: z.string(), ticks: z.array(z.string()) })),
      }),
    )
    .length(5),
})
export type GoalMapDraft = z.infer<typeof GoalMapDraft>

const DAY = /^\d{4}-\d{2}-\d{2}$/

let client: Anthropic | undefined

export async function draftGoalMap(input: { goal: string; summit: string; today: string }): Promise<GoalMapDraft> {
  client ??= new Anthropic()
  const response = await client.beta.messages.parse({
    model: GOAL_MAP_MODEL,
    max_tokens: 4000,
    system: [{ type: 'text', text: readFileSync(fileURLToPath(PROMPT), 'utf8'), cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: JSON.stringify(input) }],
    output_config: { format: betaZodOutputFormat(GoalMapDraft) },
  })
  if (!response.parsed_output) throw new Error(`goal map: no plan (${response.stop_reason})`)
  return clampDates(response.parsed_output, input.today, input.summit)
}

/** Whatever the model says: dates are real, in order, inside today…summit, and the summit island lands on the day. */
export function clampDates(d: GoalMapDraft, today: string, summit: string): GoalMapDraft {
  let prev = today
  const islands = d.islands.map((isl, i) => {
    let due = DAY.test(isl.due) && !Number.isNaN(Date.parse(isl.due)) ? isl.due : summit
    if (due <= prev) due = prev
    if (due > summit) due = summit
    if (i === d.islands.length - 1) due = summit
    prev = due
    return { ...isl, due, steps: isl.steps.slice(0, 6).map((s) => ({ title: s.title.slice(0, 80), ticks: s.ticks.slice(0, 4).map((t) => t.slice(0, 100)) })) }
  })
  return { islands }
}
