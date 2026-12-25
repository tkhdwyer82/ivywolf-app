// apps/mobile/app/map/index.tsx
// All islands (Figma G2 "the journey to launch" 3115:2917): her goal, the days to the summit and to the island she's
// on, five progress segments, then the five islands. An island's scene shows once she arrives; before that it's a
// dusk gradient with "Scene unlocks when you arrive" (tap → the locked toast). No map yet → Set your mountain.

import { useEffect, useState } from 'react'
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Redirect, router } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated'
import { font } from '@/components/onboarding/kit'
import { Back, Countdown, IslandArt, Pill, Progress, mc } from '@/components/map/kit'
import { allSteps, allStepsDone, currentIsland, daysUntil, islandDone, loadGoalMap, saveGoalMap, shortDay, unlocked, useGoalMap } from '@/lib/goalMap'

export default function AllIslands() {
  const insets = useSafeAreaInsets()
  const { loaded, map } = useGoalMap()
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    loadGoalMap()
  }, [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2200)
    return () => clearTimeout(t)
  }, [toast])

  if (!loaded) return <View style={{ flex: 1, backgroundColor: mc.paper }} />
  if (!map) return <Redirect href="/map/new" />

  const here = currentIsland(map)
  const done = map.islands.filter(islandDone).length

  const editGoal = () =>
    Alert.alert('Start a new map?', 'This map and its ticks are cleared.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'New map', style: 'destructive', onPress: () => (saveGoalMap(null), router.replace('/map/new')) },
    ])

  return (
    <View style={{ flex: 1, backgroundColor: mc.paper }}>
      <ScrollView contentContainerStyle={[s.page, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32 }]}>
        <View style={s.head}>
          <Back />
          <View style={{ flex: 1 }}>
            <Text style={s.overline}>Your goal</Text>
            <Text style={s.goal} numberOfLines={2}>
              {map.goal}
            </Text>
          </View>
          <Pressable onPress={editGoal} style={s.edit} accessibilityRole="button">
            <Text style={s.editText}>Edit goal</Text>
          </Pressable>
        </View>

        <Countdown
          label="Summit in"
          days={daysUntil(map.summit)}
          date={shortDay(map.summit)}
          sideLabel={`${map.islands[here].name} due`}
          sideValue={`${shortDay(map.islands[here].due).split(' ')[0]} · ${Math.max(0, daysUntil(map.islands[here].due))} days`}
        />
        <View style={{ marginTop: 14 }}>
          <Progress done={done} of={map.islands.length} />
        </View>
        <Text style={s.meta}>
          Island {here + 1} of 5 · {allStepsDone(map)} of {allSteps(map)} steps done
        </Text>

        {map.islands.map((isl, i) => {
          const open = unlocked(map, i)
          return (
            <Pressable
              key={isl.name}
              onPress={() => (open ? router.push(`/map/island/${i}`) : setToast(`Finish ${map.islands[i - 1].name} to sail here`))}
              style={({ pressed }) => [s.tile, pressed && { opacity: 0.9 }]}
              accessibilityRole="button"
              accessibilityLabel={`${isl.name}: ${isl.title}${open ? '' : ', locked'}`}
            >
              <IslandArt index={i} open={open} height={120}>
                <View style={s.tileIn}>
                  <Pill text={`${i + 1} · ${isl.name}`} lime={i === here} />
                  {!open ? (
                    <View style={s.lock}>
                      <SymbolView name="lock.fill" size={12} tintColor={mc.white} />
                      <Text style={s.lockText}>Scene unlocks when you arrive</Text>
                    </View>
                  ) : islandDone(isl) ? (
                    <View style={s.lock}>
                      <SymbolView name="checkmark.circle.fill" size={13} tintColor={mc.lime} />
                      <Text style={s.lockText}>Left the island</Text>
                    </View>
                  ) : null}
                </View>
              </IslandArt>
              <View style={s.under}>
                <Text style={s.tileTitle} numberOfLines={1}>
                  {isl.title}
                </Text>
                <Text style={s.tileDue}>{shortDay(isl.due)}</Text>
              </View>
            </Pressable>
          )
        })}
        <Text style={s.foot}>A plan, not a promise.</Text>
      </ScrollView>
      {toast ? (
        <Animated.View entering={FadeIn} exiting={FadeOut} style={[s.toast, { bottom: insets.bottom + 24 }]}>
          <SymbolView name="lock.fill" size={13} tintColor={mc.white} />
          <Text style={s.toastText}>{toast}</Text>
        </Animated.View>
      ) : null}
    </View>
  )
}

const s = StyleSheet.create({
  page: { paddingHorizontal: 20 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  overline: { fontFamily: font.regular, fontSize: 12, color: mc.muted },
  goal: { fontFamily: font.medium, fontSize: 17, color: mc.ink },
  edit: { height: 30, paddingHorizontal: 12, borderRadius: 15, backgroundColor: '#E6E3DD', justifyContent: 'center' },
  editText: { fontFamily: font.medium, fontSize: 12, color: mc.ink },
  meta: { fontFamily: font.regular, fontSize: 12, color: mc.muted, marginTop: 8, marginBottom: 14 },
  tile: { marginBottom: 14 },
  tileIn: { flex: 1, padding: 10, justifyContent: 'space-between' },
  lock: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  lockText: { fontFamily: font.medium, fontSize: 12, color: mc.white },
  under: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 8, gap: 8 },
  tileTitle: { flex: 1, fontFamily: font.medium, fontSize: 15, color: mc.ink },
  tileDue: { fontFamily: font.regular, fontSize: 12, color: mc.muted },
  foot: { fontFamily: font.regular, fontSize: 12, color: mc.muted, textAlign: 'center', marginTop: 6 },
  toast: { position: 'absolute', left: 20, right: 20, height: 52, borderRadius: 16, backgroundColor: mc.ink, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 },
  toastText: { fontFamily: font.medium, fontSize: 14, color: mc.white },
})
