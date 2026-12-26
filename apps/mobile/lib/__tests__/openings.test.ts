import { AWAY_MS, awayLongEnough, nextFilm, parseOpening } from '../openings'

describe('openings', () => {
  it('takes the films in turn, wrapping round', () => {
    expect(nextFilm(null, 3)).toBe(0)
    expect(nextFilm(0, 3)).toBe(1)
    expect(nextFilm(2, 3)).toBe(0)
    expect(nextFilm(0, 1)).toBe(0)
  })
  it('plays again only after a long enough time away', () => {
    expect(awayLongEnough(null, 10)).toBe(false)
    expect(awayLongEnough(0, AWAY_MS - 1)).toBe(false)
    expect(awayLongEnough(0, AWAY_MS)).toBe(true)
  })
  it('reads back what it saved', () => {
    expect(parseOpening('{"film":2}')).toBe(2)
    expect(parseOpening('nope')).toBeNull()
  })
})
