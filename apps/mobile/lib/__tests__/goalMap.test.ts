import { currentIsland, daysUntil, fromDraft, islandDates, parseMap, starterDraft, stepsDone, toggleTick, unlocked } from '../goalMap'

const NOW = new Date(2026, 11, 26)

describe('goal map', () => {
  it('spreads island dates to the summit, the last on the day', () => {
    const d = islandDates('2027-03-26', NOW)
    expect(d).toHaveLength(5)
    expect(d[4]).toBe('2027-03-26')
    expect([...d].sort()).toEqual(d)
  })

  it('builds a starter map of five islands with nothing ticked', () => {
    const m = fromDraft('Launch my Kickstarter', '2027-03-02', starterDraft('2027-03-02', NOW), 'starter', NOW)
    expect(m.islands.map((i) => i.name)).toEqual(['Hut Island', 'Harbour Island', 'Waterfall Island', 'Lighthouse Island', 'The Summit'])
    expect(m.islands[4].due).toBe('2027-03-02')
    expect(m.islands.flatMap((i) => i.steps).length).toBe(20)
    expect(currentIsland(m)).toBe(0)
    expect(unlocked(m, 1)).toBe(false)
  })

  it('unlocks the next island once every tick on this one is done', () => {
    let m = fromDraft('g', '2027-03-02', starterDraft('2027-03-02', NOW), 'starter', NOW)
    m.islands[0].steps.forEach((st, j) => st.ticks.forEach((_, k) => (m = toggleTick(m, 0, j, k))))
    expect(stepsDone(m.islands[0])).toBe(m.islands[0].steps.length)
    expect(currentIsland(m)).toBe(1)
    expect(unlocked(m, 1)).toBe(true)
    m = toggleTick(m, 0, 0, 0)
    expect(currentIsland(m)).toBe(0)
  })

  it('fills gaps in a short or odd draft from the starter', () => {
    const m = fromDraft('g', '2027-03-02', { islands: [{ title: 'Design it', due: 'bad', steps: [] }] }, 'claude', NOW)
    expect(m.islands).toHaveLength(5)
    expect(m.islands[0].title).toBe('Design it')
    expect(m.islands[0].steps.length).toBeGreaterThan(0)
    expect(/^\d{4}-\d{2}-\d{2}$/.test(m.islands[0].due)).toBe(true)
  })

  it('counts days and reads back what it saved', () => {
    expect(daysUntil('2027-01-02', NOW)).toBe(7)
    const m = fromDraft('g', '2027-03-02', starterDraft('2027-03-02', NOW), 'starter', NOW)
    expect(parseMap(JSON.stringify(m))?.goal).toBe('g')
    expect(parseMap('nope')).toBeNull()
  })
})

import { goalDate } from '../goalMap'

describe('goalDate', () => {
  const now = new Date(2026, 11, 27)
  it('reads the day in a goal, always ahead', () => {
    expect(goalDate('To get to a 50k Kickstarter by 1st March', now)).toBe('2027-03-01')
    expect(goalDate('Launch on March 2', now)).toBe('2027-03-02')
    expect(goalDate('Open the studio 14 Feb 2028', now)).toBe('2028-02-14')
    expect(goalDate('Done by 1 December', now)).toBe('2027-12-01')
    expect(goalDate('Ship it by end of April', now)).toBe('2027-04-30')
    expect(goalDate('10k followers in 6 weeks', now)).toBe('2027-02-07')
    expect(goalDate('Launch my Kickstarter', now)).toBeNull()
    expect(goalDate('30 February launch', now)).toBeNull()
  })
})
