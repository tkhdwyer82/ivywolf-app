// apps/mobile/components/map/kit.tsx
// Shared pieces of the goal map screens (Figma ▶ GOAL JOURNEY 3114:2917): colours, the island art (or its locked
// gradient), the dark countdown card, the five-segment progress bar and the round back button.

import type { ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { router } from 'expo-router'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useVideoPlayer, VideoView } from 'expo-video'
import { SymbolView } from 'expo-symbols'
import { font } from '@/components/onboarding/kit'

export const mc = {
  paper: '#F1F0EC',
  ink: '#1C1C1F',
  muted: '#7A766E',
  line: '#DED9D4',
  white: '#FFFFFF',
  lime: '#D9F06F',
  night: '#18192E',
  nightCard: '#262640',
  red: '#C8442F',
} as const

/** The island scenes, cut from Figma's world art (G1g 3364:3416). */
export const ISLAND_ART = [
  require('@/assets/map/island-hut.jpg'),
  require('@/assets/map/island-harbour.jpg'),
  require('@/assets/map/island-waterfall.jpg'),
  require('@/assets/map/island-lighthouse.jpg'),
  require('@/assets/map/island-summit.jpg'),
]
export const WORLD_ART = require('@/assets/map/world-map.jpg')
/** Live scenes, where Tim has one: Hut Island ("Day 1 - Ivy", the TIM hut). The rest show their still. */
export const ISLAND_FILMS: (number | null)[] = [require('@/assets/map/hut-island.mp4'), null, null, null, null]
/** Set your mountain (F1's empty state): the cliff over the valley. */
export const MOUNTAIN_FILM = require('@/assets/map/mountain.mp4')

/** A scene film: muted, looping, behind whatever sits on the card. */
export function SceneFilm({ source }: { source: number }) {
  const player = useVideoPlayer(source, (p) => {
    p.loop = true
    p.muted = true
    p.audioMixingMode = 'mixWithOthers'
    p.play()
  })
  return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />
}

// Locked scenes (G2): a dusk gradient per island until she arrives.
const LOCKED: [string, string][] = [
  ['#2C4A44', '#8C6A4A'],
  ['#2E4A4E', '#A0764E'],
  ['#2D4D45', '#6F8F86'],
  ['#2E3550', '#B79A52'],
  ['#3A2A33', '#B06A48'],
]

export function IslandArt({ index, open, height, film, children }: { index: number; open: boolean; height: number; film?: number; children?: ReactNode }) {
  const live = film ?? (open ? ISLAND_FILMS[index] : null)
  return (
    <View style={[k.art, { height }]}>
      {open ? (
        <>
          <Image source={ISLAND_ART[index]} style={StyleSheet.absoluteFill} contentFit="cover" />
          {live ? <SceneFilm source={live} /> : null}
        </>
      ) : (
        <LinearGradient colors={LOCKED[index]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      )}
      {children}
    </View>
  )
}

export function Pill({ text, lime }: { text: string; lime?: boolean }) {
  return (
    <View style={[k.pill, lime && { backgroundColor: mc.lime }]}>
      <Text style={[k.pillText, lime && { color: mc.ink }]}>{text}</Text>
    </View>
  )
}

export function Countdown({ label, days, date, sideLabel, sideValue }: { label: string; days: number; date: string; sideLabel: string; sideValue: string }) {
  return (
    <View style={k.count}>
      <View style={{ flex: 1 }}>
        <Text style={k.countLabel}>{label}</Text>
        <Text style={k.countBig}>{days < 0 ? 'Past due' : `${days} ${days === 1 ? 'day' : 'days'}`}</Text>
        <Text style={k.countLabel}>{date}</Text>
      </View>
      <View style={k.countRule} />
      <View style={{ justifyContent: 'center', maxWidth: 140 }}>
        <Text style={k.countLabel}>{sideLabel}</Text>
        <Text style={k.countSide}>{sideValue}</Text>
      </View>
    </View>
  )
}

export function Progress({ done, of }: { done: number; of: number }) {
  return (
    <View style={k.bar}>
      {Array.from({ length: of }, (_, i) => (
        <View key={i} style={[k.seg, i < done && { backgroundColor: mc.lime }, i === done && { backgroundColor: mc.ink, opacity: 0.25 }]} />
      ))}
    </View>
  )
}

export function Back({ dark }: { dark?: boolean }) {
  return (
    <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={10} style={[k.back, dark && { backgroundColor: mc.nightCard }]} accessibilityRole="button" accessibilityLabel="Back">
      <SymbolView name="chevron.left" size={16} tintColor={dark ? mc.white : mc.ink} />
    </Pressable>
  )
}

export const k = StyleSheet.create({
  art: { borderRadius: 18, overflow: 'hidden', backgroundColor: mc.night },
  pill: { alignSelf: 'flex-start', paddingHorizontal: 10, height: 26, borderRadius: 13, backgroundColor: 'rgba(28,28,31,0.72)', justifyContent: 'center' },
  pillText: { fontFamily: font.medium, fontSize: 12, color: mc.white },
  count: { flexDirection: 'row', backgroundColor: mc.ink, borderRadius: 18, padding: 16, gap: 14 },
  countLabel: { fontFamily: font.regular, fontSize: 12, color: 'rgba(255,255,255,0.6)' },
  countBig: { fontFamily: font.medium, fontSize: 34, color: mc.lime, marginVertical: 2 },
  countRule: { width: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.3)' },
  countSide: { fontFamily: font.medium, fontSize: 16, color: mc.white, marginTop: 4 },
  bar: { flexDirection: 'row', gap: 4 },
  seg: { flex: 1, height: 8, borderRadius: 2, backgroundColor: mc.line },
  back: { width: 36, height: 36, borderRadius: 18, backgroundColor: mc.white, alignItems: 'center', justifyContent: 'center' },
})
