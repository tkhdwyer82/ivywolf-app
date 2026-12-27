// apps/mobile/app/profile.tsx
// Profile (F5 "Pro feed (toggle)" 2435:1083, F5c "Pro + Creator feed on" 3012:2931), opened from the avatar on Home.
// Her photo or initials, name and @handle, what she's made this week, then the mode switch: Pro | Pro + Creator — the
// same choice as setup's "How will you use Ivy?" (P2), saved on the phone (lib/onboarding). Under it one line on what
// the mode does and "See your feed →" back to Home. Pro + Creator adds the lime Creator Hub. Then Created (her ideas,
// newest first) and Saved (her projects).
// Your map opens the goal map (app/map). Not yet: Edit profile (its place shows Voice notes, the screen the avatar used to open) and the Ivy Mini status line.

import { useCallback, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { router, useFocusEffect } from 'expo-router'
import { Image } from 'expo-image'
import { SymbolView } from 'expo-symbols'
import { useAuth, useUser } from '@clerk/clerk-expo'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSupabase } from '@/lib/supabase'
import { cardPicture, type CardRow } from '@/lib/home'
import { chooseUse, useOnboarding, type UseMode } from '@/lib/onboarding'
import { AvatarInitials } from '@/components/AvatarInitials'
import { font } from '@/components/onboarding/kit'
import { MODE_LINE, MODE_LABEL, handleOf, weekLine } from '@/lib/profile'
import { Nav } from '@/components/Nav'

const C = { paper: '#F1F0EC', ink: '#1C1C1F', muted: '#7A766E', chip: '#E6E3DD', lime: '#D9F06F', white: '#FFFFFF', line: '#DED9D4' } as const

type Created = { id: string; title: string; picture: string | null }
type Saved = { id: string; name: string }

export default function Profile() {
  const insets = useSafeAreaInsets()
  const supabase = useSupabase()
  const { userId } = useAuth()
  const { user } = useUser()
  const { state } = useOnboarding()
  const mode: UseMode = state.use ?? 'creator'
  const [tab, setTab] = useState<'created' | 'saved'>('created')
  const [created, setCreated] = useState<Created[] | null>(null)
  const [saved, setSaved] = useState<Saved[]>([])
  const [week, setWeek] = useState<{ notes: number; projects: number } | null>(null)

  useFocusEffect(
    useCallback(() => {
      if (!userId) return
      let live = true
      const since = new Date(Date.now() - 7 * 86_400_000).toISOString()
      Promise.all([
        supabase
          .from('cards')
          .select('id, title, frame_url, frame_status, frame_attribution, created_at')
          .order('created_at', { ascending: false })
          .limit(30),
        supabase.from('projects').select('id, name, kind').order('is_default', { ascending: false }).order('created_at'),
        supabase.from('recordings').select('id', { count: 'exact', head: true }).is('discarded_at', null).gte('recorded_at', since),
      ]).then(([cards, projects, notes]) => {
        if (!live) return
        setCreated(
          ((cards.data ?? []) as (Pick<CardRow, 'frame_url' | 'frame_status' | 'frame_attribution'> & { id: string; title: string })[]).map((c) => ({
            id: c.id,
            title: c.title,
            picture: cardPicture(c),
          })),
        )
        const ps = ((projects.data ?? []) as { id: string; name: string; kind: string | null }[]).filter((p) => p.kind !== 'things')
        setSaved(ps.map((p) => ({ id: p.id, name: p.name })))
        setWeek({ notes: notes.count ?? 0, projects: ps.length })
      })
      return () => {
        live = false
      }
    }, [supabase, userId]),
  )

  const name = user?.fullName ?? user?.firstName ?? 'You'

  return (
    <View style={[s.root, { paddingTop: insets.top + 8 }]}>
      <View style={s.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={12} accessibilityRole="button" accessibilityLabel="Back">
          <SymbolView name="chevron.left" size={20} tintColor={C.ink} />
        </Pressable>
        <Pressable onPress={() => router.push('/notes')} hitSlop={12} accessibilityRole="button" accessibilityLabel="Voice notes">
          <SymbolView name="waveform" size={20} tintColor={C.ink} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 120 }} showsVerticalScrollIndicator={false}>
        <View style={s.head}>
          <AvatarInitials name={name} uri={user?.hasImage ? user.imageUrl : null} size={56} />
          <View style={{ flex: 1 }}>
            <Text style={s.name} numberOfLines={1}>
              {name}
            </Text>
            <Text style={s.handle} numberOfLines={1}>
              {handleOf(user?.username, user?.primaryEmailAddress?.emailAddress)}
            </Text>
          </View>
        </View>
        {week ? <Text style={s.stats}>{weekLine(week.notes, week.projects)}</Text> : <Text style={s.stats}> </Text>}

        {/* Pro | Pro + Creator (F5 / F5c): the selected half is ink. */}
        <View style={s.segment} accessibilityRole="tablist">
          {(['pro', 'creator'] as UseMode[]).map((m) => {
            const on = m === mode
            return (
              <Pressable
                key={m}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                onPress={() => chooseUse(m)}
                style={[s.segmentHalf, on && s.segmentOn]}
              >
                <Text style={[s.segmentText, on && { color: C.white }]}>{MODE_LABEL[m]}</Text>
              </Pressable>
            )
          })}
        </View>
        <View style={s.modeRow}>
          <Text style={s.modeLine} numberOfLines={1}>
            {MODE_LINE[mode]}
          </Text>
          <Pressable onPress={() => router.replace('/')} hitSlop={8} accessibilityRole="link">
            <Text style={s.seeFeed}>See your feed →</Text>
          </Pressable>
        </View>

        <View style={s.buttons}>
          {mode === 'creator' ? (
            <Pressable onPress={() => router.push('/explore')} style={({ pressed }) => [s.pill, s.hub, pressed && s.pressed]} accessibilityRole="button">
              <Text style={s.pillText}>Creator Hub</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={() => router.push('/map')} style={({ pressed }) => [s.pill, pressed && s.pressed]} accessibilityRole="button">
            <Text style={s.pillText}>Your map</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/notes')} style={({ pressed }) => [s.pill, pressed && s.pressed]} accessibilityRole="button">
            <Text style={s.pillText}>Voice notes</Text>
          </Pressable>
        </View>

        <View style={s.tabs}>
          {(['created', 'saved'] as const).map((t) => (
            <Pressable key={t} onPress={() => setTab(t)} accessibilityRole="tab" accessibilityState={{ selected: tab === t }}>
              <Text style={[s.tab, tab !== t && { color: C.muted }]}>{t === 'created' ? 'Created' : 'Saved'}</Text>
              <View style={[s.tabLine, tab !== t && { backgroundColor: 'transparent' }]} />
            </Pressable>
          ))}
        </View>

        {tab === 'created' ? (
          <View style={s.grid}>
            {(created ?? []).map((c) => (
              <Pressable key={c.id} style={s.cell} onPress={() => router.push(`/idea/${c.id}`)} accessibilityRole="button" accessibilityLabel={c.title}>
                <View style={s.picture}>
                  {c.picture ? <Image source={{ uri: c.picture }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
                </View>
                <Text style={s.caption} numberOfLines={1}>
                  {c.title}
                </Text>
              </Pressable>
            ))}
            {created && created.length === 0 ? <Text style={s.empty}>Say an idea out loud and it lands here.</Text> : null}
          </View>
        ) : (
          <View style={s.saved}>
            {saved.map((p) => (
              <Pressable key={p.id} onPress={() => router.push(`/project/${p.id}`)} style={({ pressed }) => [s.savedRow, pressed && s.pressed]} accessibilityRole="button">
                <Text style={s.savedName}>{p.name}</Text>
                <SymbolView name="chevron.right" size={13} tintColor={C.muted} />
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
      <Nav room="profile" />
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.paper },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, height: 40, alignItems: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, marginTop: 8 },
  name: { fontFamily: font.medium, fontSize: 22, color: C.ink },
  handle: { fontFamily: font.regular, fontSize: 13, color: C.muted, marginTop: 2 },
  stats: { fontFamily: font.regular, fontSize: 13, color: C.ink, paddingHorizontal: 16, marginTop: 14 },
  segment: { flexDirection: 'row', marginHorizontal: 16, marginTop: 16, padding: 3, borderRadius: 12, backgroundColor: C.chip },
  segmentHalf: { flex: 1, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  segmentOn: { backgroundColor: C.ink },
  segmentText: { fontFamily: font.medium, fontSize: 13, color: C.ink },
  modeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, marginTop: 10, gap: 8 },
  modeLine: { flex: 1, fontFamily: font.regular, fontSize: 12, color: C.muted },
  seeFeed: { fontFamily: font.medium, fontSize: 12, color: C.ink },
  buttons: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginTop: 14 },
  pill: { height: 38, paddingHorizontal: 16, borderRadius: 19, backgroundColor: C.chip, justifyContent: 'center' },
  hub: { backgroundColor: C.lime },
  pillText: { fontFamily: font.medium, fontSize: 14, color: C.ink },
  pressed: { opacity: 0.8 },
  tabs: { flexDirection: 'row', justifyContent: 'center', gap: 24, marginTop: 26, marginBottom: 14 },
  tab: { fontFamily: font.medium, fontSize: 16, color: C.ink },
  tabLine: { height: 2, borderRadius: 1, backgroundColor: C.ink, marginTop: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, gap: 8 },
  cell: { width: '31.5%' },
  picture: { aspectRatio: 0.78, borderRadius: 12, overflow: 'hidden', backgroundColor: C.chip },
  caption: { fontFamily: font.regular, fontSize: 12, color: C.ink, marginTop: 6, marginBottom: 8 },
  empty: { fontFamily: font.regular, fontSize: 14, color: C.muted, paddingHorizontal: 4, paddingTop: 8 },
  saved: { paddingHorizontal: 16, gap: 8 },
  savedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: C.white,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: C.line,
  },
  savedName: { fontFamily: font.medium, fontSize: 15, color: C.ink },
})
