// apps/mobile/app/map/new.tsx
// Set your mountain, as Figma runs it: G1 "what's your mountain" 3115:3020 → G1c "Ivy builds the map" 3357:3567 →
// G1f "Meet your hero" 3364:3378 → G1g "Your first map" 3364:3415.
// She types a goal (or taps one of four). A day in the goal ("…by 1st March") sets the summit; otherwise she picks how
// far away it is. Ivy draws the map — Claude's plan from the web API, or the phone's starter plan — while G1c shows her
// goal as a message, Ivy's reply and the build ticking through. Next · You shows her hero on Hut Island; then G1g, Save.

import { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Alert, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { router } from 'expo-router'
import { Image } from 'expo-image'
import { useAuth } from '@clerk/clerk-expo'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Animated, { FadeIn } from 'react-native-reanimated'
import { font } from '@/components/onboarding/kit'
import { SymbolView } from 'expo-symbols'
import { Back, HeroOnIsland, ISLAND_ART, ISLAND_FILMS, SceneFilm, WORLD_ART, mc } from '@/components/map/kit'
import { addDays, allSteps, goalDate, HORIZONS, isoDay, saveGoalMap, shortDay, type GoalMap } from '@/lib/goalMap'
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
  // A day named in the goal wins until she taps a chip.
  const [chipPicked, setChipPicked] = useState(false)
  const named = useMemo(() => goalDate(goal), [goal])
  const [busy, setBusy] = useState(false)
  const [asked, setAsked] = useState<string | null>(null)
  const [draft, setDraft] = useState<GoalMap | null>(null)
  const [step, setStep] = useState<'ask' | 'build' | 'hero' | 'map'>('ask')

  const build = async (text: string) => {
    const g = text.trim()
    if (g.length < 3 || busy) return
    setGoal(g)
    setBusy(true)
    setAsked(g)
    setStep('build')
    const fromGoal = chipPicked ? null : goalDate(g)
    const summit = fromGoal ?? isoDay(addDays(new Date(), HORIZONS[horizon].days))
    const token = await getToken().catch(() => null)
    setDraft(await buildMap(g, summit, token))
    setBusy(false)
  }

  if (step === 'build' && asked) return <Building goal={asked} map={draft} onNext={() => setStep('hero')} onBack={() => (setStep('ask'), setDraft(null))} />
  if (step === 'hero') return <MeetHero onNext={() => setStep('map')} />
  if (step === 'map' && draft) return <FirstMap map={draft} onSave={() => (saveGoalMap(draft), router.replace('/map'))} onRedo={() => (setDraft(null), setStep('ask'))} />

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
          {named && !chipPicked ? (
            <View style={[s.chip, s.chipOn]}>
              <Text style={[s.chipText, { color: mc.white }]}>{shortDay(named)} · from your goal</Text>
            </View>
          ) : null}
          {HORIZONS.map((h, i) => {
            const on = (chipPicked || !named) && i === horizon
            return (
              <Pressable key={h.label} onPress={() => (setHorizon(i), setChipPicked(true))} style={[s.chip, on && s.chipOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
                <Text style={[s.chipText, on && { color: mc.white }]}>{h.label}</Text>
              </Pressable>
            )
          })}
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

/** G1c: her goal as a message, Ivy's one reply, and the build ticking through; Next · You once the map is drawn. */
function Building({ goal, map, onNext, onBack }: { goal: string; map: GoalMap | null; onNext: () => void; onBack: () => void }) {
  const insets = useSafeAreaInsets()
  const [shown, setShown] = useState(0)
  const lines = map
    ? ['5 islands to the summit', `${allSteps(map)} steps · dated to ${shortDay(map.summit)}`, 'Your hero is ready']
    : ['5 islands to the summit', 'Dating the steps…', 'Your hero is ready']
  useEffect(() => {
    if (shown >= lines.length || (!map && shown >= 1)) return
    const t = setTimeout(() => setShown((n) => n + 1), 700)
    return () => clearTimeout(t)
  }, [shown, map, lines.length])
  const ready = !!map && shown >= lines.length
  return (
    <View style={{ flex: 1, backgroundColor: mc.paper }}>
      <ScrollView contentContainerStyle={[s.page, { paddingTop: insets.top + 8, paddingBottom: 120 }]}>
        <Back onPress={onBack} />
        <View style={s.hero}>
          <Image source={ISLAND_ART[0]} style={StyleSheet.absoluteFill} contentFit="cover" />
          {ISLAND_FILMS[0] ? <SceneFilm source={ISLAND_FILMS[0]} /> : null}
        </View>
        <Animated.View entering={FadeIn} style={s.mine}>
          <Text style={s.mineText}>{goal}</Text>
        </Animated.View>
        <Animated.View entering={FadeIn.delay(400)} style={s.ivyRow}>
          <Image source={require('@/assets/figma/ivy-face.png')} style={s.ivyFace} contentFit="contain" />
          <View style={s.ivyBubble}>
            <Text style={s.ivyText}>Love it. I’ll draw your map — the islands, the steps and the dates — to get you there.</Text>
          </View>
        </Animated.View>
        <Animated.View entering={FadeIn.delay(800)} style={s.buildCard}>
          <Text style={s.buildOver}>BUILDING YOUR MAP</Text>
          {lines.map((l, i) => (
            <Text key={l} style={[s.buildLine, i >= shown && { opacity: 0.35 }]}>
              {i < shown ? '✓' : '…'} {l}
            </Text>
          ))}
        </Animated.View>
      </ScrollView>
      <View style={[s.bottom, { paddingBottom: insets.bottom + 16 }]}>
        <Pressable onPress={onNext} disabled={!ready} style={[s.dark, !ready && { opacity: 0.35 }]} accessibilityRole="button">
          {ready ? <Text style={s.darkText}>Next · You</Text> : <ActivityIndicator color={mc.white} />}
        </Pressable>
      </View>
    </View>
  )
}

/** G1f: her hero standing on Hut Island. Recreate (from her own photos) is coming. */
function MeetHero({ onNext }: { onNext: () => void }) {
  const insets = useSafeAreaInsets()
  return (
    <View style={{ flex: 1, backgroundColor: mc.paper }}>
      <View style={[s.page, { paddingTop: insets.top + 8, flex: 1 }]}>
        <Back />
        <View style={[s.hero, { height: 360 }]}>
          <Image source={ISLAND_ART[0]} style={StyleSheet.absoluteFill} contentFit="cover" />
          {ISLAND_FILMS[0] ? <SceneFilm source={ISLAND_FILMS[0]} /> : null}
          <HeroOnIsland />
        </View>
        <Text style={s.title}>Meet your hero.</Text>
        <Text style={s.sub}>This is you on the map. Every step you take, they take too.</Text>
      </View>
      <View style={[s.bottom, { paddingBottom: insets.bottom + 16 }]}>
        <Pressable onPress={onNext} style={s.dark} accessibilityRole="button">
          <Text style={s.darkText}>Next</Text>
        </Pressable>
        <Pressable
          onPress={() => Alert.alert('Make your hero', 'Soon you’ll be able to make your hero from your own photos, in any style.')}
          style={s.recreate}
          accessibilityRole="button"
        >
          <SymbolView name="arrow.clockwise" size={13} tintColor={mc.ink} />
          <Text style={s.recreateText}>Recreate</Text>
        </Pressable>
      </View>
    </View>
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
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { height: 32, paddingHorizontal: 12, borderRadius: 16, backgroundColor: mc.white, justifyContent: 'center' },
  chipOn: { backgroundColor: mc.ink },
  chipText: { fontFamily: font.medium, fontSize: 13, color: mc.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { width: '48%', minHeight: 92, backgroundColor: mc.white, borderRadius: 16, padding: 14 },
  tag: { fontFamily: font.monoBold, fontSize: 9, color: '#6B4FD8', marginBottom: 8 },
  cardText: { fontFamily: font.medium, fontSize: 16, color: mc.ink, lineHeight: 20 },
  busy: { fontFamily: font.medium, fontSize: 15, color: mc.ink, marginTop: 28, textAlign: 'center' },
  mine: { alignSelf: 'flex-end', backgroundColor: mc.ink, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 11, marginTop: 18, maxWidth: '85%' },
  mineText: { fontFamily: font.medium, fontSize: 15, color: mc.white },
  ivyRow: { flexDirection: 'row', gap: 10, marginTop: 14, alignItems: 'flex-start' },
  ivyFace: { width: 30, height: 30, marginTop: 4 },
  ivyBubble: { flex: 1, backgroundColor: mc.white, borderRadius: 18, padding: 14 },
  ivyText: { fontFamily: font.regular, fontSize: 15, color: mc.ink, lineHeight: 21 },
  buildCard: { backgroundColor: mc.ink, borderRadius: 16, padding: 14, marginTop: 10, marginLeft: 40, gap: 4 },
  buildOver: { fontFamily: font.mono, fontSize: 10, color: 'rgba(255,255,255,0.55)', marginBottom: 4 },
  buildLine: { fontFamily: font.regular, fontSize: 14, color: mc.white },
  bottom: { position: 'absolute', left: 20, right: 20, bottom: 0, gap: 14, alignItems: 'center' },
  dark: { alignSelf: 'stretch', height: 52, borderRadius: 26, backgroundColor: mc.ink, alignItems: 'center', justifyContent: 'center' },
  darkText: { fontFamily: font.medium, fontSize: 16, color: mc.white },
  recreate: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  recreateText: { fontFamily: font.medium, fontSize: 14, color: mc.ink },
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
