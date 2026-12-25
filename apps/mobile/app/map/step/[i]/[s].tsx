// apps/mobile/app/map/step/[i]/[s].tsx
// One step (Figma G3b "Step 5 · Leave the island" 3141:3225): its ticks, each a circle she taps. On an island's last
// step the dark note says what finishing it does; finishing the island's last tick says the next one is open.

import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Redirect, router, useLocalSearchParams } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import * as Haptics from 'expo-haptics'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Animated, { FadeIn } from 'react-native-reanimated'
import { font } from '@/components/onboarding/kit'
import { Back, mc } from '@/components/map/kit'
import { islandDone, tick, ticksDone, unlocked, useGoalMap } from '@/lib/goalMap'

export default function StepPage() {
  const insets = useSafeAreaInsets()
  const p = useLocalSearchParams<{ i: string; s: string }>()
  const i = Number(p.i)
  const j = Number(p.s)
  const { map } = useGoalMap()
  const isl = map?.islands[i]
  const st = isl?.steps[j]
  if (!map || !isl || !st || !unlocked(map, i)) return <Redirect href="/map" />

  const next = map.islands[i + 1]
  const leaving = j === isl.steps.length - 1 && !!next
  const left = islandDone(isl)

  return (
    <ScrollView style={{ flex: 1, backgroundColor: mc.paper }} contentContainerStyle={[s.page, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32 }]}>
      <Back />
      <Text style={s.title}>{st.title}</Text>
      <Text style={s.meta}>
        {isl.name} · step {j + 1} · {ticksDone(st)} of {st.ticks.length} done
      </Text>
      {st.ticks.map((t, k) => (
        <Pressable
          key={t.id}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {})
            tick(i, j, k)
          }}
          style={s.tick}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: t.done }}
        >
          <View style={[s.circle, t.done && { backgroundColor: mc.ink, borderColor: mc.ink }]}>{t.done ? <SymbolView name="checkmark" size={12} tintColor={mc.lime} /> : null}</View>
          <Text style={[s.tickText, t.done && { color: mc.muted, textDecorationLine: 'line-through' }]}>{t.title}</Text>
        </Pressable>
      ))}

      {left && next ? (
        <Animated.View entering={FadeIn} style={[s.note, { backgroundColor: mc.lime }]}>
          <Text style={[s.noteText, { color: mc.ink }]}>You’ve left {isl.name}. {next.name} is open.</Text>
          <Pressable onPress={() => router.replace(`/map/island/${i + 1}`)} hitSlop={8} accessibilityRole="button">
            <Text style={[s.noteText, { color: mc.ink, fontFamily: font.medium, marginTop: 6 }]}>Sail to {next.name} →</Text>
          </Pressable>
        </Animated.View>
      ) : left && !next ? (
        <Animated.View entering={FadeIn} style={[s.note, { backgroundColor: mc.lime }]}>
          <Text style={[s.noteText, { color: mc.ink }]}>Summit reached. {map.goal} — done.</Text>
        </Animated.View>
      ) : leaving ? (
        <View style={s.note}>
          <Text style={s.noteText}>Finishing this rows the boat to {next.name} and unlocks its scene.</Text>
        </View>
      ) : null}
    </ScrollView>
  )
}

const s = StyleSheet.create({
  page: { paddingHorizontal: 20 },
  title: { fontFamily: font.medium, fontSize: 28, color: mc.ink, marginTop: 18 },
  meta: { fontFamily: font.regular, fontSize: 12, color: mc.muted, marginTop: 6, marginBottom: 18 },
  tick: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  circle: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: '#9C978F', alignItems: 'center', justifyContent: 'center' },
  tickText: { flex: 1, fontFamily: font.regular, fontSize: 16, color: mc.ink },
  note: { backgroundColor: mc.ink, borderRadius: 14, padding: 14, marginTop: 18 },
  noteText: { fontFamily: font.regular, fontSize: 13, color: mc.white, lineHeight: 18 },
})
