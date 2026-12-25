import { canSeal, deliverAt, EMPTY, parseState, sealDream, DREAM_MAX } from '../onboarding'

jest.mock('expo-file-system', () => ({ File: jest.fn(), Paths: { document: '/doc' } }))

describe('onboarding', () => {
  it('starts every step unseen', () => {
    expect(parseState(null)).toEqual(EMPTY)
    expect(parseState('not json')).toEqual(EMPTY)
  })

  it('keeps only valid fields from the stored file', () => {
    const s = parseState(JSON.stringify({ introSeen: true, completed: 'yes', use: 'boss', dream: { text: 1 } }))
    expect(s).toEqual({ introSeen: true, completed: false, use: null, dream: null })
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
})
