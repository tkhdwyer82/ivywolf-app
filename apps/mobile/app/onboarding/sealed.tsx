// apps/mobile/app/onboarding/sealed.tsx
// After a real dream: the gate opens (D2a, Figma 3526:3438, the portal film opening from the centre, ~6 s, no text),
// then sealed (D2, 3280:3408): "Welcome" and "Your future self will receive this in 365d" come in over the open
// portal, and a moment later setup is complete and the guards in app/_layout.tsx open Home. A tap skips ahead.
// The portal film plays first (PORTAL_FILM); without it, a light opening from the centre over the cave stands in.
// D2's cave is the clean one, before any text (d2-cave.jpg, the story film's first frame), with "Welcome" near the top
// as in Figma, and it holds long enough to read before Home.

import { useCallback, useEffect, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Animated, { Easing, FadeIn, interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { useFocusEffect } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { createVideoPlayer, VideoView, type VideoPlayer, type VideoSource } from 'expo-video'
import { completeOnboarding, DREAM_DAYS } from '@/lib/onboarding'
import { font, ob } from '@/components/onboarding/kit'

/** Drop the portal film in assets/onboarding/portal.mp4 and set: const PORTAL_FILM: VideoSource | null = require('@/assets/onboarding/portal.mp4') */
const PORTAL_FILM: VideoSource | null = null
const PORTAL_MS = PORTAL_FILM ? 6000 : 2600
const TEXT_HOLD_MS = 5000
const D2_CAVE = require('@/assets/onboarding/d2-cave.jpg')

export default function Sealed() {
  const insets = useSafeAreaInsets()
  const [phase, setPhase] = useState<'portal' | 'text'>('portal')
  const [player, setPlayer] = useState<VideoPlayer | null>(null)
  const glow = useSharedValue(0)

  useFocusEffect(
    useCallback(() => {
      if (!PORTAL_FILM) return
      const p = createVideoPlayer(PORTAL_FILM)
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
    glow.value = withTiming(1, { duration: PORTAL_MS, easing: Easing.out(Easing.cubic) })
    const toText = setTimeout(() => setPhase('text'), PORTAL_MS)
    const toHome = setTimeout(completeOnboarding, PORTAL_MS + TEXT_HOLD_MS)
    return () => {
      clearTimeout(toText)
      clearTimeout(toHome)
    }
  }, [glow])

  const portal = useAnimatedStyle(() => ({
    // The light swells from the centre, then settles back so the words read over the open portal.
    opacity: interpolate(glow.value, [0, 0.55, 1], [0, 0.85, 0.22]),
    transform: [{ scale: 0.05 + 3.2 * glow.value }],
  }))

  return (
    <Pressable
      style={s.root}
      onPress={phase === 'portal' ? () => setPhase('text') : completeOnboarding}
      accessibilityRole="button"
      accessibilityLabel="Continue to Ivy"
    >
      <StatusBar style="light" />
      <Image source={D2_CAVE} style={StyleSheet.absoluteFill} contentFit="cover" />
      {player ? (
        <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />
      ) : (
        <View style={s.portalWrap} pointerEvents="none">
          <Animated.View style={[s.portal, portal]} />
        </View>
      )}
      {phase === 'text' ? (
        <View style={[s.top, { top: insets.top + 50 }]}>
          <Animated.Text entering={FadeIn.duration(700)} style={s.welcome}>
            Welcome
          </Animated.Text>
          <Animated.Text entering={FadeIn.delay(500).duration(700)} style={s.line}>
            Your future self will receive this in {DREAM_DAYS}d
          </Animated.Text>
        </View>
      ) : null}
    </Pressable>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#2A2016' },
  portalWrap: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  portal: {
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: '#FFF4E2',
    shadowColor: '#FFE9C7',
    shadowOpacity: 1,
    shadowRadius: 60,
  },
  top: { position: 'absolute', left: 24, right: 24, alignItems: 'center' },
  welcome: { fontFamily: font.medium, fontSize: 34, color: ob.sand, textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 8 },
  line: { fontFamily: font.regular, fontSize: 17, color: ob.sand, marginTop: 10, textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 6 },
})
