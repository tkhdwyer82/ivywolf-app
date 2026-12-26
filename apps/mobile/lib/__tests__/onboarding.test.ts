import { canSeal, clock, closeDoor, deliverAt, EMPTY, judgeDream, lockMinutes, msUntilOpen, parseState, sealDream, DREAM_MAX } from '../onboarding'

jest.mock('expo-file-system', () => ({ File: jest.fn(), Paths: { document: '/doc' } }))

describe('onboarding', () => {
  it('starts every step unseen', () => {
    expect(parseState(null)).toEqual(EMPTY)
    expect(parseState('not json')).toEqual(EMPTY)
  })

  it('keeps only valid fields from the stored file', () => {
    const s = parseState(JSON.stringify({ introSeen: true, completed: 'yes', use: 'boss', dream: { text: 1 } }))
    expect(s).toEqual({ ...EMPTY, introSeen: true })
    expect(parseState(JSON.stringify({ use: 'pro' })).use).toBe('pro')
  })

  it('needs a real dream before Next turns on', () => {
    expect(canSeal('')).toBe(false)
    expect(canSeal('  ab ')).toBe(false)
    expect(canSeal('Open my own studio by the sea')).toBe(true)
    expect(canSeal('x'.repeat(DREAM_MAX + 1))).toBe(false)
  })

  it('sends the dream back 365 days after it was sealed', () => {
    const sealed = new Date('2026-12-25T06:00:00.000Z')
    expect(deliverAt(sealed).toISOString()).toBe('2027-12-25T06:00:00.000Z')
    const s = sealDream(EMPTY, '  Open my own studio by the sea.  ', sealed)
    expect(s.dream).toEqual({
      text: 'Open my own studio by the sea.',
      sealedAt: '2026-12-25T06:00:00.000Z',
      deliverAt: '2027-12-25T06:00:00.000Z',
    })
  })

  it('tells a dream from an everyday want', () => {
    expect(judgeDream('Eat a waffle for dinner.')).toBe('weak')
    expect(judgeDream('Buy new sneakers.')).toBe('weak')
    expect(judgeDream('lol')).toBe('weak')
    expect(judgeDream('Open my own studio by the sea and make work I’m proud of.')).toBe('strong')
    expect(judgeDream('Launch Ivy Wolf and quit my job')).toBe('strong')
    expect(judgeDream('Walk the length of Japan with my daughter')).toBe('strong')
    expect(judgeDream('Kickstarter for IVY')).toBe('strong')
    expect(judgeDream('Get to 10k followers')).toBe('strong')
    expect(judgeDream('asdfgh jjjjj')).toBe('weak')
    expect(judgeDream('pizza')).toBe('weak')
  })

  it('closes the door for longer each time, never more than 7 days', () => {
    expect([1, 2, 3, 4, 5, 6, 9].map(lockMinutes)).toEqual([10, 30, 60, 1440, 2880, 10080, 10080])
    const now = new Date('2026-12-25T06:00:00.000Z')
    const once = closeDoor(EMPTY, now)
    expect(once.gate).toEqual({ weakCount: 1, lockedUntil: '2026-12-25T06:10:00.000Z' })
    expect(closeDoor(once, now).gate.lockedUntil).toBe('2026-12-25T06:30:00.000Z')
    expect(msUntilOpen(once, now)).toBe(600_000)
    expect(msUntilOpen(once, new Date('2026-12-25T06:11:00.000Z'))).toBe(0)
  })

  it('shows the lock clock the way Figma does', () => {
    expect(clock(599_000)).toBe('09:59')
    expect(clock(1_799_000)).toBe('29:59')
    expect(clock(3_600_000)).toBe('1:00:00')
    expect(clock(2 * 86_400_000 + 3 * 3_600_000)).toBe('2d 3h')
  })
})
