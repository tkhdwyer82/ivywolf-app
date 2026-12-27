// apps/mobile/components/map/HomeMap.tsx
// "Your Map" on Home (Figma F1 "Home (main) · empty state · Set your mountain" 3163:3181 and F1c "Home · goal on top"
// 3122:2933). No map yet: a scene card with "Set your mountain" and a ⊕, and a row "Step 1 - Change." with Start, both
// to Set your mountain (/map/new). With a map: "Milestone k of 5", the island she's on (tap → that island), then a
// sideways row of her next steps — "Step 3 of 5 · Next", the step, its island's due day, Open → the step.

import { useEffect, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { Image } from 'expo-image'
import { router } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { font } from '@/components/onboarding/kit'
import { HeroOnIsland, IslandArt, MOUNTAIN_FILM, Pill, mc } from '@/components/map/kit'
import { currentIsland, loadGoalMap, shortDay, stepDone, stepsDone, useGoalMap } from '@/lib/goalMap'

export function HomeMap() {
  const { loaded, map } = useGoalMap()
  const [page, setPage] = useState<number | null>(null)
  const { width } = useWindowDimensions()
  const side = (width - CARD_W) / 2
  useEffect(() => {
    loadGoalMap()
  }, [])
  if (!loaded) return null

  const here = map ? currentIsland(map) : 0
  const isl = map?.islands[here]
  // F1c: every step of the island in a row, the next one centred, done ones peeking with a tick.
  const firstOpen = isl ? isl.steps.findIndex((st) => !stepDone(st)) : 0
  const first = firstOpen < 0 ? Math.max(0, (isl?.steps.length ?? 1) - 1) : firstOpen

  return (
    <View style={s.wrap}>
      <View style={s.head}>
        <Image source={require('@/assets/figma/f1-route.svg')} style={{ width: 20, height: 20 }} />
        <Text style={s.title}>Your Map</Text>
        <Text style={s.meta}>{map ? `Milestone ${here + 1} of 5` : 'Not set yet'}</Text>
      </View>

      {!map || !isl ? (
        <>
          <Pressable onPress={() => router.push('/map/new')} accessibilityRole="button" accessibilityLabel="Set your mountain">
            <IslandArt index={0} open height={190} film={MOUNTAIN_FILM}>
              <View style={s.emptyIn}>
                <Text style={s.emptyTitle}>Set your mountain</Text>
                <View style={s.plus}>
                  <SymbolView name="plus" size={16} weight="semibold" tintColor={mc.ink} />
                </View>
              </View>
            </IslandArt>
          </Pressable>
          <View style={s.stepRow}>
            <Text style={s.stepRowText}>Step 1 - Change.</Text>
            <Pressable onPress={() => router.push('/map/new')} style={s.start} accessibilityRole="button">
              <Text style={s.startText}>Start</Text>
            </Pressable>
          </View>
        </>
      ) : (
        <>
          <Pressable onPress={() => router.push(`/map/island/${here}`)} accessibilityRole="button" accessibilityLabel={`${isl.name}: ${isl.title}`}>
            <IslandArt index={here} open height={200}>
              {here === 0 ? <HeroOnIsland /> : null}
              <View style={s.artIn}>
                <Pill text={here === 4 ? 'The summit' : 'Leave the island'} />
              </View>
              {/* F1c: expand to the whole map (top left), and the island's progress up the right edge. */}
              <Pressable onPress={() => router.push('/map')} hitSlop={8} style={s.expand} accessibilityRole="button" accessibilityLabel="Open your map">
                <SymbolView name="arrow.up.left.and.arrow.down.right" size={13} tintColor={mc.white} />
              </Pressable>
              <View style={s.rail} pointerEvents="none">
                <View style={s.railTrack}>
                  <View style={[s.railFill, { height: `${Math.round((stepsDone(isl) / Math.max(1, isl.steps.length)) * 100)}%` }]} />
                </View>
                <SymbolView name="hourglass" size={12} tintColor={mc.white} />
              </View>
            </IslandArt>
          </Pressable>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[s.carousel, { paddingHorizontal: side }]}
            style={s.carouselBox}
            snapToInterval={CARD_W + GAP}
            decelerationRate="fast"
            contentOffset={{ x: first * (CARD_W + GAP), y: 0 }}
            onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / (CARD_W + GAP)))}
          >
            {isl.steps.map((st, j) => {
              const done = stepDone(st)
              return (
                <Pressable key={st.id} onPress={() => router.push(`/map/step/${here}/${j}`)} style={[s.next, done && s.nextDone]} accessibilityRole="button">
                  {done ? (
                    <View style={s.check}>
                      <SymbolView name="checkmark" size={11} weight="bold" tintColor={mc.white} />
                    </View>
                  ) : null}
                  <View style={{ flex: 1 }}>
                    <Text style={s.nextMeta}>
                      Step {j + 1} of {isl.steps.length}
                      {j === first && !done ? ' · Next' : done ? ' · Done' : ''}
                    </Text>
                    <Text style={[s.nextTitle, done && { color: mc.muted }]} numberOfLines={2}>
                      {st.title}
                    </Text>
                    <Text style={s.nextMeta}>
                      {isl.name} · due {shortDay(isl.due)}
                    </Text>
                  </View>
                  {!done ? (
                    <View style={[s.open, j !== first && s.openQuiet]}>
                      <Text style={s.openText}>Open</Text>
                    </View>
                  ) : null}
                </Pressable>
              )
            })}
          </ScrollView>
          <View style={s.dots}>
            {isl.steps.map((st, k) => (
              <View key={st.id} style={[s.dotPage, k === (page ?? first) && s.dotOn]} />
            ))}
          </View>
        </>
      )}
    </View>
  )
}

const CARD_W = 286
const GAP = 10

const s = StyleSheet.create({
  wrap: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 14 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  title: { flex: 1, fontFamily: font.medium, fontSize: 18, color: mc.ink },
  meta: { fontFamily: font.regular, fontSize: 13, color: mc.muted },
  emptyIn: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', padding: 14 },
  emptyTitle: { fontFamily: font.medium, fontSize: 22, color: mc.white, textShadowColor: 'rgba(0,0,0,0.45)', textShadowRadius: 8 },
  plus: { width: 40, height: 40, borderRadius: 20, backgroundColor: mc.white, alignItems: 'center', justifyContent: 'center' },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: mc.white,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: mc.line,
    paddingLeft: 16,
    paddingRight: 8,
    height: 56,
    marginTop: 10,
  },
  stepRowText: { fontFamily: font.medium, fontSize: 15, color: mc.ink },
  start: { height: 38, paddingHorizontal: 18, borderRadius: 19, backgroundColor: mc.ink, justifyContent: 'center' },
  startText: { fontFamily: font.medium, fontSize: 14, color: mc.white },
  artIn: { flex: 1, padding: 10, justifyContent: 'flex-end' },
  carouselBox: { marginHorizontal: -20, marginTop: 12 },
  carousel: { gap: GAP },
  expand: { position: 'absolute', top: 10, left: 10, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(28,28,31,0.55)', alignItems: 'center', justifyContent: 'center' },
  rail: { position: 'absolute', top: 14, bottom: 12, right: 12, alignItems: 'center', gap: 6 },
  railTrack: { flex: 1, width: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.35)', justifyContent: 'flex-end', overflow: 'hidden' },
  railFill: { width: 4, borderRadius: 2, backgroundColor: mc.lime },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 5, marginTop: 10 },
  dotPage: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#CFCAC2' },
  dotOn: { width: 14, backgroundColor: mc.ink },
  next: {
    width: CARD_W,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: mc.white,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: mc.line,
    padding: 14,
  },
  nextMeta: { fontFamily: font.regular, fontSize: 12, color: mc.muted },
  nextTitle: { fontFamily: font.medium, fontSize: 16, color: mc.ink, marginVertical: 3 },
  open: { height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: mc.lime, borderWidth: 1, borderColor: mc.ink, justifyContent: 'center' },
  openQuiet: { backgroundColor: '#EEEBE6', borderColor: 'transparent' },
  nextDone: { opacity: 0.75 },
  check: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#8A857D', alignItems: 'center', justifyContent: 'center' },
  openText: { fontFamily: font.medium, fontSize: 14, color: mc.ink },
})
