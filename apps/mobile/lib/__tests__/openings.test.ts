import { AWAY_MS, awayLongEnough, nextOpening, parseOpening } from '../openings'

jest.mock('@/assets/openings/screen.mp4', () => 1, { virtual: true })

describe('openings', () => {
  it('takes films and lines in turn, wrapping round', () => {
    expect(nextOpening(null, 3, 6)).toEqual({ film: 0, line: 0 })
    expect(nextOpening({ film: 2, line: 5 }, 3, 6)).toEqual({ film: 0, line: 0 })
    expect(nextOpening({ film: 0, line: 2 }, 3, 6)).toEqual({ film: 1, line: 3 })
  })
  it('plays again only after a long enough time away', () => {
    expect(awayLongEnough(null, 10)).toBe(false)
    expect(awayLongEnough(0, AWAY_MS - 1)).toBe(false)
    expect(awayLongEnough(0, AWAY_MS)).toBe(true)
  })
  it('reads back what it saved', () => {
    expect(parseOpening('{"film":1,"line":4}')).toEqual({ film: 1, line: 4 })
    expect(parseOpening('nope')).toBeNull()
  })
})
