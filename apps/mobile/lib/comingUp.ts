// apps/mobile/lib/comingUp.ts
// "Coming up" on Home (Figma F1 / F1c): her next calendar events, from the phone's own calendar (expo-calendar), read
// only on the phone and never sent anywhere. Grouped by day, at most three days and two events a day, like the frame.

export interface CalEvent {
  id: string
  title: string
  start: Date
  end: Date
  allDay: boolean
  location: string | null
}

export interface CalDay {
  key: string
  date: Date
  today: boolean
  events: CalEvent[]
}

const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

/** Upcoming (not yet ended) events, grouped by start day, soonest first. */
export function groupDays(events: CalEvent[], now = new Date(), maxDays = 3, perDay = 2): CalDay[] {
  const ahead = events.filter((e) => e.end.getTime() > now.getTime()).sort((a, b) => a.start.getTime() - b.start.getTime())
  const days: CalDay[] = []
  for (const e of ahead) {
    const d = new Date(e.start.getFullYear(), e.start.getMonth(), e.start.getDate())
    let day = days.find((x) => sameDay(x.date, d))
    if (!day) {
      if (days.length >= maxDays) break
      day = { key: d.toISOString(), date: d, today: sameDay(d, now), events: [] }
      days.push(day)
    }
    if (day.events.length < perDay) day.events.push(e)
  }
  return days
}

/** "2:00 pm", "All day", and "In 12 min" when it starts within the hour. */
export function timeLine(e: CalEvent, now = new Date()): { time: string; soon: string | null } {
  if (e.allDay) return { time: 'All day', soon: null }
  const h = e.start.getHours()
  const m = e.start.getMinutes()
  const time = `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`
  const mins = Math.round((e.start.getTime() - now.getTime()) / 60_000)
  const soon = mins > 0 && mins <= 60 ? `In ${mins} min` : mins <= 0 && e.end.getTime() > now.getTime() ? 'Now' : null
  return { time, soon }
}

export const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const MONTH_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
