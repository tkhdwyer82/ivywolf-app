// apps/mobile/app/onboarding/sealed.tsx
// Sealed (D2, Figma 3280:3408): the gate line stays faded behind; "Welcome", then "Your future self will receive this
// in 365d", then "Let's make dreams happen." fades in. A moment later setup is complete and the guards in
// app/_layout.tsx open Home. A tap anywhere goes straight on.

import { useEffect } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import Animated, { FadeIn } from 'react-native-reanimated'
import { StatusBar } from 'expo-status-bar'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { completeOnboarding, DREAM_DAYS } from '@/lib/onboarding'
import { DreamBackdrop, Typewriter } from '@/components/onboarding/DreamBackdrop'
import { ob } from '@/components/onboarding/kit'

const HOLD_MS = 4200

export default function Sealed() {
  const insets = useSafeAreaInsets()

  useEffect(() => {
    const t = setTimeout(completeOnboarding, HOLD_MS)
    return () => clearTimeout(t)
  }, [])

  return (
    <Pressable style={s.root} onPress={completeOnboarding} accessibilityRole="button" accessibilityLabel="Continue to Ivy">
      <StatusBar style="light" />
      <DreamBackdrop dim={0.25} />
      <View style={[s.top, { paddingTop: insets.top + 56 }]}>
        <Typewriter faded />
      </View>
      <View style={s.centre}>
        <Animated.Text entering={FadeIn.duration(700)} style={s.welcome}>
          Welcome
        </Animated.Text>
        <Animated.Text entering={FadeIn.delay(500).duration(700)} style={s.line}>
          Your future self will receive this in {DREAM_DAYS}d
        </Animated.Text>
        <Animated.Text entering={FadeIn.delay(1800).duration(900)} style={s.last}>
          Let’s make dreams happen.
        </Animated.Text>
      </View>
    </Pressable>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#2A2016' },
  top: { paddingHorizontal: 24 },
  centre: { position: 'absolute', left: 24, right: 24, top: '42%', alignItems: 'center' },
  welcome: { fontSize: 34, fontWeight: '500', color: ob.sand, letterSpacing: -0.5 },
  line: { fontSize: 15, color: ob.sand, marginTop: 10, textAlign: 'center' },
  last: { fontSize: 15, color: ob.sand, marginTop: 28, opacity: 0.9, fontStyle: 'italic' },
})
