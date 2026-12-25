import { handleOf, MODE_LABEL, MODE_LINE, weekLine } from '../profile'

describe('profile', () => {
  it('labels the two modes as Figma does', () => {
    expect(MODE_LABEL).toEqual({ pro: 'Pro', creator: 'Pro + Creator' })
    expect(MODE_LINE.pro).toBe('Work suggestions and your board')
    expect(MODE_LINE.creator).toBe('Adds inspiration, Recreate and Pro Collab')
  })

  it('makes a handle from the username, else the email', () => {
    expect(handleOf('timdwyer', 'tkhdwyer@gmail.com')).toBe('@timdwyer')
    expect(handleOf(null, 'tkhdwyer@gmail.com')).toBe('@tkhdwyer')
    expect(handleOf(undefined, undefined)).toBe('')
  })

  it('counts the week', () => {
    expect(weekLine(18, 6)).toBe('18 notes this week · 6 folders')
    expect(weekLine(1, 1)).toBe('1 note this week · 1 folder')
  })
})
