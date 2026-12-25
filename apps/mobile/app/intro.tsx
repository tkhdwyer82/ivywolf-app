// apps/mobile/app/intro.tsx
// First launch intro (P0, Figma 3209:3241): the CRT intro film full-bleed, sound on, played once, with a small
// "Skip ›" pill top right. When it ends or she skips, it's marked seen and the guards in app/_layout.tsx move her on
// (to sign in, or straight into setup if she's already signed in). The film ships inside the app
// (assets/onboarding/intro.mp4), so it starts instantly and works offline on the very first open. Leaving the app
// and coming back resumes it.

import { useCallback, useEffect, useState } from 'react'
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native'
import { BlurView } from 'expo-blur'
import { SymbolView } from 'expo-symbols'
import { useFocusEffect } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { createVideoPlayer, VideoView, type VideoPlayer } from 'expo-video'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { markIntroSeen } from '@/lib/onboarding'
import { font } from '@/components/onboarding/kit'

const FILM = require('@/assets/onboarding/intro.mp4')

export default function Intro() {
  const insets = useSafeAreaInsets()
  const [player, setPlayer] = useState<VideoPlayer | null>(null)

  // Same ownership rule as the Mini showroom: the focus effect makes, pauses and releases the player, in that order.
  useFocusEffect(
    useCallback(() => {
      const p = createVideoPlayer(FILM)
      p.loop = false
      p.muted = false
      p.play()
      setPlayer(p)
      return () => {
        setPlayer(null)
        p.pause()
        p.release()
      }
    }, []),
  )

  useEffect(() => {
    if (!player) return
    const sub = player.addListener('playToEnd', () => markIntroSeen())
    return () => sub.remove()
  }, [player])

  // iOS pauses the film when she leaves the app; coming back, it carries on from where it stopped (or, if it
  // finished while away, she moves on) instead of sitting on a frozen frame.
  useEffect(() => {
    if (!player) return
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return
      const d = player.duration
      if (d > 0 && player.currentTime >= d - 0.25) markIntroSeen()
      else player.play()
    })
    return () => sub.remove()
  }, [player])

  return (
    <View style={s.root}>
      <StatusBar style="light" />
      {player ? <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} /> : null}
      {/* Skip (Figma "btn · Skip intro"): 73 × 34 frosted pill, 16 from the right, white 12 % over a blur with a 1 pt
          white 28 % edge; "Skip" 14 medium and a chevron, both white 85 %. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Skip intro"
        hitSlop={12}
        onPress={() => markIntroSeen()}
        style={({ pressed }) => [s.skip, { top: insets.top + 3 }, pressed && { opacity: 0.7 }]}
      >
        <BlurView intensity={24} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={s.skipFill} />
        <Text style={s.skipText}>Skip</Text>
        <SymbolView name="chevron.right" size={11} weight="semibold" tintColor="rgba(255,255,255,0.85)" />
      </Pressable>
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  skip: {
    position: 'absolute',
    right: 16,
    height: 34,
    borderRadius: 17,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingLeft: 15,
    paddingRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  skipFill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.12)' },
  skipText: { color: 'rgba(255,255,255,0.85)', fontFamily: font.medium, fontSize: 14 },
})
