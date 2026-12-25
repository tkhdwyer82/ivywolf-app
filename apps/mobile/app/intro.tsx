// apps/mobile/app/intro.tsx
// First launch intro (P0, Figma 3209:3241): the CRT intro film full-bleed, sound on, played once, with a small
// "Skip ›" pill top right. When it ends or she skips, it's marked seen and the guards in app/_layout.tsx move her on
// (to sign in, or straight into setup if she's already signed in). The film ships inside the app
// (assets/onboarding/intro.mp4), so it starts instantly and works offline on the very first open.

import { useCallback, useEffect, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useFocusEffect } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { createVideoPlayer, VideoView, type VideoPlayer } from 'expo-video'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { markIntroSeen } from '@/lib/onboarding'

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

  return (
    <View style={s.root}>
      <StatusBar style="light" />
      {player ? <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} /> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Skip intro"
        hitSlop={12}
        onPress={() => markIntroSeen()}
        style={[s.skip, { top: insets.top + 12 }]}
      >
        <Text style={s.skipText}>Skip ›</Text>
      </Pressable>
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  skip: {
    position: 'absolute',
    right: 16,
    paddingHorizontal: 14,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  skipText: { color: '#fff', fontSize: 14, fontWeight: '500' },
})
