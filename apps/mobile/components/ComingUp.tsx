// apps/mobile/components/ComingUp.tsx
// "Coming up" on Home (Figma F1 3163:3181 / F1c 3122:2933): the month on the right, then up to three days — the date
// large, the weekday (a red dot on today), and up to two events each with its time ("In 12 min" in red when close).
// Read from the phone's calendar only once she allows it; until then one quiet row asks. Nothing leaves the phone.

import { useCallback, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useFocusEffect } from 'expo-router'
import { Image } from 'expo-image'
import { font } from '@/components/onboarding/kit'
import { mc } from '@/components/map/kit'
import { groupDays, MONTH_LONG, timeLine, WEEKDAY, type CalDay } from '@/lib/comingUp'

type State = { kind: 'loading' } | { kind: 'ask' } | { kind: 'off' } | { kind: 'days'; days: CalDay[] }

async function calendar() {
  try {
    return await import('expo-calendar')
  } catch {
    return null
  }
}

async function read(): Promise<CalDay[]> {
  const C = await calendar()
  if (!C) return []
  const cals = await C.getCalendars(C.EntityTypes.EVENT)
  const now = new Date()
  const until = new Date(now.getTime() + 14 * 86_400_000)
  const events = await C.listEvents(
    cals.map((c) => c.id),
    now,
    until,
  )
  return groupDays(
    events.map((e) => ({
      id: e.id,
      title: e.title || 'Busy',
      start: new Date(e.startDate),
      end: new Date(e.endDate),
      allDay: !!e.allDay,
      location: e.location ?? null,
    })),
    now,
  )
}

export function ComingUp() {
  const [state, setState] = useState<State>({ kind: 'loading' })

  const load = useCallback(async () => {
    const C = await calendar()
    if (!C) return setState({ kind: 'off' })
    try {
      const p = await C.getCalendarPermissions()
      if (!p.granted) return setState(p.canAskAgain ? { kind: 'ask' } : { kind: 'off' })
      setState({ kind: 'days', days: await read() })
    } catch {
      setState({ kind: 'off' })
    }
  }, [])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  const ask = async () => {
    const C = await calendar()
    if (!C) return
    await C.requestCalendarPermissions().catch(() => null)
    load()
  }

  if (state.kind === 'loading' || state.kind === 'off') return null
  const now = new Date()

  return (
    <View style={s.wrap}>
      <View style={s.head}>
        <Image source={require('@/assets/figma/f1-calendar.svg')} style={{ width: 20, height: 20 }} />
        <Text style={s.title}>Coming up</Text>
        <Text style={s.meta}>{MONTH_LONG[now.getMonth()]}</Text>
      </View>
      {state.kind === 'ask' ? (
        <Pressable onPress={ask} style={s.askRow} accessibilityRole="button">
          <Text style={s.askText}>Show what’s coming up from your calendar</Text>
          <Text style={s.askGo}>Allow</Text>
        </Pressable>
      ) : state.days.length === 0 ? (
        <View style={s.card}>
          <Text style={[s.askText, { padding: 16 }]}>Nothing in your calendar for the next two weeks.</Text>
        </View>
      ) : (
        <View style={s.card}>
          {state.days.map((d, i) => (
            <View key={d.key} style={[s.day, i > 0 && s.dayLine]}>
              <Text style={[s.date, !d.today && { color: mc.muted }]}>{d.date.getDate()}</Text>
              <View style={s.wdWrap}>
                <Text style={s.wd}>{WEEKDAY[d.date.getDay()]}</Text>
                {d.today ? <View style={s.dot} /> : null}
              </View>
              <View style={[s.events, d.today && s.eventsToday]}>
                {d.events.map((e) => {
                  const t = timeLine(e, now)
                  return (
                    <View key={e.id} style={s.event}>
                      <Text style={s.evTitle} numberOfLines={1}>
                        {e.title}
                      </Text>
                      <Text style={s.evMeta} numberOfLines={1}>
                        {t.time}
                        {t.soon ? (
                          <Text>
                            {' · '}
                            <Text style={{ color: mc.red }}>{t.soon}</Text>
                          </Text>
                        ) : null}
                        {e.location ? ` · ${e.location}` : ''}
                      </Text>
                    </View>
                  )
                })}
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  )
}

const s = StyleSheet.create({
  wrap: { paddingHorizontal: 20, paddingBottom: 14 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  title: { flex: 1, fontFamily: font.medium, fontSize: 18, color: mc.ink },
  meta: { fontFamily: font.regular, fontSize: 13, color: mc.muted },
  card: { backgroundColor: mc.white, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, borderColor: mc.line },
  day: { flexDirection: 'row', paddingVertical: 14, paddingHorizontal: 14 },
  dayLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: mc.line, borderStyle: 'dashed' },
  date: { width: 34, fontFamily: font.medium, fontSize: 22, color: mc.ink },
  wdWrap: { width: 50, flexDirection: 'row', alignItems: 'flex-start', gap: 5, paddingTop: 5 },
  wd: { fontFamily: font.regular, fontSize: 13, color: mc.muted },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: mc.red, marginTop: 5 },
  events: { flex: 1, borderLeftWidth: 2, borderLeftColor: mc.line, paddingLeft: 10, gap: 10 },
  eventsToday: { borderLeftColor: mc.ink },
  event: {},
  evTitle: { fontFamily: font.medium, fontSize: 15, color: mc.ink },
  evMeta: { fontFamily: font.regular, fontSize: 12, color: mc.muted, marginTop: 2 },
  askRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: mc.white, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, borderColor: mc.line, paddingHorizontal: 16, height: 56 },
  askText: { flex: 1, fontFamily: font.regular, fontSize: 14, color: mc.muted },
  askGo: { fontFamily: font.medium, fontSize: 14, color: mc.ink },
})
