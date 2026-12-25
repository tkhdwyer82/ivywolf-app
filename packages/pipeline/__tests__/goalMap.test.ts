// The goal map's plan: whatever the model returns, dates stay real, in order and inside today…summit.
//   npm test -w @ivywolf/pipeline
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clampDates } from '../goalMap'

const isl = (due: string) => ({ title: 't', due, steps: [{ title: 's', ticks: ['x'] }] })

test('dates are clamped into order and the last island lands on the summit', () => {
  const out = clampDates({ islands: [isl('2026-01-01'), isl('2027-01-20'), isl('nope'), isl('2027-09-09'), isl('2027-02-01')] }, '2026-12-26', '2027-03-02')
  assert.deepEqual(out.islands.map((i) => i.due), ['2026-12-26', '2027-01-20', '2027-03-02', '2027-03-02', '2027-03-02'])
})
