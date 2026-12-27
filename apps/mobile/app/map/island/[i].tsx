// apps/mobile/app/map/island/[i].tsx
// One island (Figma G3 "Your Map · Hut Island" 3114:2918): days to get off it, the scene, the milestone, and its
// steps — done ones greyed with a tick, the rest with how many ticks are left. Tap a step for its ticks (G3b).

import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Redirect, router, useLocalSearchParams } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { font } from '@/components/onboarding/kit'
import { Back, Countdown, HeroOnIsland, IslandArt, Pill, mc } from '@/components/map/kit'
import { daysUntil, shortDay, stepDone, stepsDone, ticksDone, unlocked, useGoalMap } from '@/lib/goalMap'

export default function IslandPage() {
  const insets = useSafeAreaInsets()
  const { i } = useLocalSearchParams<{ i: string }>()
  const index = Number(i)
  const { map } = useGoalMap()
  if (!map || !(index >= 0 && index < map.islands.length) || !unlocked(map, index)) return <Redirect href="/map" />
  const isl = map.islands[index]
  const last = isl.steps.length - 1

  return (
    <ScrollView style={{ flex: 1, backgroundColor: mc.paper }} contentContainerStyle={[s.page, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32 }]}>
      <Back />
      <View style={s.mapRow}>
        <SymbolView name="map" size={16} tintColor={mc.ink} />
        <Text style={s.mapLabel}>Your Map</Text>
      </View>
      <Countdown
        label={index === 4 ? 'Reach the summit in' : 'Get off the island in'}
        days={daysUntil(isl.due)}
        date={shortDay(isl.due)}
        sideLabel={map.goal.length > 22 ? `${map.goal.slice(0, 21)}…` : map.goal}
        sideValue={`${shortDay(map.summit).split(' ')[0]} · ${Math.max(0, daysUntil(map.summit))} days`}
      />
      <View style={{ marginTop: 14 }}>
        <IslandArt index={index} open height={200}>
          {index === 0 ? <HeroOnIsland /> : null}
          <View style={s.artIn}>
            <Pill text={index === 4 ? 'The summit' : 'Leave the island'} />
          </View>
        </IslandArt>
      </View>
      <Text style={s.title}>{isl.title}</Text>
      <Text style={s.meta}>
        {isl.name} · {stepsDone(isl)} of {isl.steps.length} steps done
      </Text>

      <View style={s.list}>
        {isl.steps.map((st, j) => {
          const done = stepDone(st)
          return (
            <Pressable
              key={st.id}
              onPress={() => router.push(`/map/step/${index}/${j}`)}
              style={({ pressed }) => [s.row, j < last && s.rowLine, pressed && { backgroundColor: '#F7F6F3' }]}
              accessibilityRole="button"
              accessibilityLabel={`${st.title}${done ? ', done' : ''}`}
            >
              <View style={[s.dot, done && { backgroundColor: '#CFCAC2' }, !done && j === last && index < 4 && { backgroundColor: mc.ink }]}>
                {done ? <SymbolView name="checkmark" size={12} tintColor={mc.white} /> : j === last && index < 4 ? <SymbolView name="sailboat.fill" size={12} tintColor={mc.white} /> : null}
              </View>
              <Text style={[s.rowText, done && { color: mc.muted }]} numberOfLines={2}>
                {st.title}
              </Text>
              <Text style={s.rowRight}>{done ? 'Done' : `${ticksDone(st)} of ${st.ticks.length}`}</Text>
              <SymbolView name="chevron.right" size={12} tintColor={mc.muted} />
            </Pressable>
          )
        })}
      </View>
    </ScrollView>
  )
}

const s = StyleSheet.create({
  page: { paddingHorizontal: 20 },
  mapRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 18, marginBottom: 14 },
  mapLabel: { fontFamily: font.medium, fontSize: 16, color: mc.ink },
  artIn: { flex: 1, padding: 10, justifyContent: 'flex-end' },
  title: { fontFamily: font.medium, fontSize: 24, color: mc.ink, marginTop: 18 },
  meta: { fontFamily: font.regular, fontSize: 12, color: mc.muted, marginTop: 4, marginBottom: 14 },
  list: { backgroundColor: mc.white, borderRadius: 18, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, minHeight: 60 },
  rowLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: mc.line },
  dot: { width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: '#CFCAC2', alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1, fontFamily: font.regular, fontSize: 15, color: mc.ink },
  rowRight: { fontFamily: font.regular, fontSize: 13, color: mc.muted },
})
