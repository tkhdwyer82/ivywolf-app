// apps/mobile/app/map/new.tsx
// Set your mountain (Figma G1 "Ask Ivy · what's your mountain" 3115:3020 → G1g "Your first map" 3364:3415).
// She types a goal (or taps one of four), picks how far away it is, and Ivy draws the map: Claude's plan from the web
// API, or the phone's starter plan when that can't be reached. G1g shows the five islands; Save my map keeps it.

import { useState } from 'react'
import { ActivityIndicator, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { router } from 'expo-router'
import { Image } from 'expo-image'
import { useAuth } from '@clerk/clerk-expo'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Animated, { FadeIn } from 'react-native-reanimated'
import { font } from '@/components/onboarding/kit'
import { Back, ISLAND_ART, ISLAND_FILMS, SceneFilm, WORLD_ART, mc } from '@/components/map/kit'
import { addDays, allSteps, HORIZONS, isoDay, saveGoalMap, shortDay, type GoalMap } from '@/lib/goalMap'
import { buildMap } from '@/lib/goalMapApi'

const SUGGESTED = [
  { tag: 'BUSINESS', goal: 'Get my biz to $1M in ARR' },
  { tag: 'LAUNCH', goal: 'Launch my Kickstarter' },
  { tag: 'HEALTH', goal: 'Lose 10kg' },
  { tag: 'CREATOR', goal: 'Grow to 10k followers' },
]

export default function NewMap() {
  const insets = useSafeAreaInsets()
  const { getToken } = useAuth()
  const [goal, setGoal] = useState('')
  const [horizon, setHorizon] = useState(1)
  const [busy, setBusy] = useState(false)
  const [draft, setDraft] = useState<GoalMap | null>(null)

  const build = async (text: string) => {
    const g = text.trim()
    if (g.length < 3 || busy) return
    setGoal(g)
    setBusy(true)
    const summit = isoDay(addDays(new Date(), HORIZONS[horizon].days))
    const token = await getToken().catch(() => null)
    setDraft(await buildMap(g, summit, token))
    setBusy(false)
  }

  if (draft) return <FirstMap map={draft} onSave={() => (saveGoalMap(draft), router.replace('/map'))} onRedo={() => setDraft(null)} />

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: mc.paper }}>
      <ScrollView contentContainerStyle={[s.page, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled">
        <Back />
        <View style={s.hero}>
          <Image source={ISLAND_ART[0]} style={StyleSheet.absoluteFill} contentFit="cover" />
          {ISLAND_FILMS[0] ? <SceneFilm source={ISLAND_FILMS[0]} /> : null}
        </View>
        <Text style={s.title}>What’s your mountain?</Text>
        <Text style={s.sub}>Say it or type it. Ivy builds the map.</Text>

        <View style={s.inputRow}>
          <TextInput
            value={goal}
            onChangeText={setGoal}
            placeholder="Tell Ivy your goal…"
            placeholderTextColor={mc.muted}
            style={s.input}
            maxLength={280}
            returnKeyType="go"
            onSubmitEditing={() => build(goal)}
            editable={!busy}
          />
          <Pressable onPress={() => build(goal)} disabled={busy || goal.trim().length < 3} style={[s.go, (busy || goal.trim().length < 3) && { opacity: 0.35 }]} accessibilityRole="button" accessibilityLabel="Build my map">
            {busy ? <ActivityIndicator color={mc.white} /> : <Text style={s.goText}>→</Text>}
          </Pressable>
        </View>

        <Text style={s.overline}>BY WHEN</Text>
        <View style={s.chips}>
          {HORIZONS.map((h, i) => (
            <Pressable key={h.label} onPress={() => setHorizon(i)} style={[s.chip, i === horizon && s.chipOn]} accessibilityRole="button" accessibilityState={{ selected: i === horizon }}>
              <Text style={[s.chipText, i === horizon && { color: mc.white }]}>{h.label}</Text>
            </Pressable>
          ))}
        </View>

        {busy ? (
          <Animated.Text entering={FadeIn} style={s.busy}>
            Ivy is drawing your map…
          </Animated.Text>
        ) : (
          <>
            <Text style={s.overline}>OR START WITH ONE</Text>
            <View style={s.grid}>
              {SUGGESTED.map((g) => (
                <Pressable key={g.goal} onPress={() => build(g.goal)} style={({ pressed }) => [s.card, pressed && { opacity: 0.8 }]} accessibilityRole="button">
                  <Text style={s.tag}>{g.tag}</Text>
                  <Text style={s.cardText}>{g.goal}</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

/** G1g: the whole world, the goal, and Save my map. */
function FirstMap({ map, onSave, onRedo }: { map: GoalMap; onSave: () => void; onRedo: () => void }) {
  const insets = useSafeAreaInsets()
  return (
    <ScrollView style={{ flex: 1, backgroundColor: mc.night }} contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
      <View style={[s.nightHead, { paddingTop: insets.top + 8 }]}>
        <Back dark />
        <Text style={s.nightTitle}>Your first map</Text>
        <Text style={s.nightMeta}>
          5 ISLANDS · {allSteps(map)} STEPS
        </Text>
      </View>
      <Image source={WORLD_ART} style={s.world} contentFit="contain" />
      <View style={{ paddingHorizontal: 20 }}>
        <Text style={s.goal}>{map.goal}</Text>
        <Text style={s.nightSub}>
          5 islands · {allSteps(map)} steps · summit {shortDay(map.summit)}
        </Text>
        <Pressable onPress={onSave} style={({ pressed }) => [s.save, pressed && { opacity: 0.85 }]} accessibilityRole="button">
          <Text style={s.saveText}>Save my map</Text>
        </Pressable>
        {map.islands.map((isl, i) => (
          <View key={isl.name} style={s.row}>
            <Text style={s.rowTitle}>
              {i + 1} · {isl.name}
            </Text>
            <Text style={s.rowSub}>
              {isl.title} · {shortDay(isl.due)}
            </Text>
          </View>
        ))}
        <Text style={s.foot}>A plan, not a promise. Tick steps off as you go; you can redraw it any time.</Text>
        {map.source === 'starter' ? <Text style={s.foot}>This is Ivy’s starter plan. She’ll tailor it to your goal once she’s online.</Text> : null}
        <Pressable onPress={onRedo} hitSlop={8} style={{ alignSelf: 'center', marginTop: 14 }} accessibilityRole="button">
          <Text style={[s.foot, { color: mc.white, textDecorationLine: 'underline' }]}>Change the goal</Text>
        </Pressable>
      </View>
    </ScrollView>
  )
}

const s = StyleSheet.create({
  page: { paddingHorizontal: 20, gap: 0 },
  hero: { height: 240, borderRadius: 18, overflow: 'hidden', marginTop: 14, backgroundColor: mc.night },
  title: { fontFamily: font.medium, fontSize: 28, color: mc.ink, marginTop: 22 },
  sub: { fontFamily: font.regular, fontSize: 14, color: mc.muted, marginTop: 6 },
  inputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: mc.white, borderRadius: 26, paddingLeft: 18, paddingRight: 6, height: 52, marginTop: 18 },
  input: { flex: 1, fontFamily: font.regular, fontSize: 16, color: mc.ink },
  go: { width: 40, height: 40, borderRadius: 20, backgroundColor: mc.ink, alignItems: 'center', justifyContent: 'center' },
  goText: { color: mc.white, fontSize: 18, fontFamily: font.medium },
  overline: { fontFamily: font.mono, fontSize: 10, color: mc.muted, marginTop: 22, marginBottom: 10, letterSpacing: 0.5 },
  chips: { flexDirection: 'row', gap: 8 },
  chip: { height: 32, paddingHorizontal: 12, borderRadius: 16, backgroundColor: mc.white, justifyContent: 'center' },
  chipOn: { backgroundColor: mc.ink },
  chipText: { fontFamily: font.medium, fontSize: 13, color: mc.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { width: '48%', minHeight: 92, backgroundColor: mc.white, borderRadius: 16, padding: 14 },
  tag: { fontFamily: font.monoBold, fontSize: 9, color: '#6B4FD8', marginBottom: 8 },
  cardText: { fontFamily: font.medium, fontSize: 16, color: mc.ink, lineHeight: 20 },
  busy: { fontFamily: font.medium, fontSize: 15, color: mc.ink, marginTop: 28, textAlign: 'center' },
  nightHead: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 8 },
  nightTitle: { flex: 1, fontFamily: font.medium, fontSize: 18, color: mc.white },
  nightMeta: { fontFamily: font.mono, fontSize: 10, color: 'rgba(255,255,255,0.55)' },
  world: { width: '100%', aspectRatio: 786 / 1180 },
  goal: { fontFamily: font.medium, fontSize: 24, color: mc.white, marginTop: 8 },
  nightSub: { fontFamily: font.regular, fontSize: 13, color: 'rgba(255,255,255,0.55)', marginTop: 4 },
  save: { height: 52, borderRadius: 26, backgroundColor: mc.paper, alignItems: 'center', justifyContent: 'center', marginTop: 18, marginBottom: 16 },
  saveText: { fontFamily: font.medium, fontSize: 16, color: mc.ink },
  row: { backgroundColor: mc.nightCard, borderRadius: 14, padding: 14, marginBottom: 8 },
  rowTitle: { fontFamily: font.medium, fontSize: 16, color: mc.white },
  rowSub: { fontFamily: font.regular, fontSize: 12, color: 'rgba(255,255,255,0.55)', marginTop: 3 },
  foot: { fontFamily: font.regular, fontSize: 12, color: 'rgba(255,255,255,0.55)', marginTop: 10, lineHeight: 17 },
})
