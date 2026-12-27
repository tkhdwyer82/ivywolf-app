import { groupDays, timeLine, type CalEvent } from '../comingUp'

const ev = (id: string, s: Date, mins = 60, allDay = false): CalEvent => ({ id, title: id, start: s, end: new Date(s.getTime() + mins * 60_000), allDay, location: null })
const now = new Date(2026, 11, 27, 13, 48)

describe('coming up', () => {
  it('groups the next events by day, three days, two a day, skipping what has ended', () => {
    const days = groupDays(
      [
        ev('gone', new Date(2026, 11, 27, 9, 0)),
        ev('a', new Date(2026, 11, 27, 14, 0)),
        ev('b', new Date(2026, 11, 27, 16, 30)),
        ev('c', new Date(2026, 11, 27, 18, 0)),
        ev('d', new Date(2026, 11, 29, 10, 0)),
        ev('e', new Date(2027, 0, 2, 0, 0), 1440, true),
        ev('f', new Date(2027, 0, 5, 9, 0)),
      ],
      now,
    )
    expect(days.map((d) => d.events.map((e) => e.id))).toEqual([['a', 'b'], ['d'], ['e']])
    expect(days[0].today).toBe(true)
  })
  it('says the time, and how soon within the hour', () => {
    expect(timeLine(ev('a', new Date(2026, 11, 27, 14, 0)), now)).toEqual({ time: '2:00 pm', soon: 'In 12 min' })
    expect(timeLine(ev('b', new Date(2026, 11, 28, 9, 5)), now)).toEqual({ time: '9:05 am', soon: null })
    expect(timeLine(ev('c', new Date(2026, 11, 28), 1440, true), now).time).toBe('All day')
  })
})
