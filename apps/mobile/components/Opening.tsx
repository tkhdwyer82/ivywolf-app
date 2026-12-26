// apps/mobile/components/Opening.tsx
// The opening (lib/openings.ts): P0 on every open — a computer-screen film full bleed, with sound, and the same
// frosted Skip pill as the intro (Figma "btn · Skip intro"). When the film ends, or she taps Skip, it fades away to
// wherever the app was going. Leaving the app mid-film and coming back carries on playing.

import { useEffect, useState } from 'react'
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native'
import { BlurView } from 'expo-blur'
import { StatusBar } from 'expo-status-bar'
import { SymbolView } from 'expo-symbols'
import { createVideoPlayer, VideoView, type VideoPlayer } from 'expo-video'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Animated, { FadeOut } from 'react-native-reanimated'
import { font } from '@/components/onboarding/kit'
import { takeNextFilm } from '@/lib/openings'

export function Opening({ onDone }: { onDone: () => void }) {
  const insets = useSafeAreaInsets()
  const [player, setPlayer] = useState<VideoPlayer | null>(null)

  useEffect(() => {
    let p: VideoPlayer | null = null
    let gone = false
    const subs: { remove: () => void }[] = []
    takeNextFilm().then((film) => {
      if (gone) return
      p = createVideoPlayer(film)
      p.loop = false
      subs.push(p.addListener('playToEnd', onDone))
      subs.push(AppState.addEventListener('change', (s) => s === 'active' && p?.play()))
      p.play()
      setPlayer(p)
    }, onDone)
    return () => {
      gone = true
      subs.forEach((x) => x.remove())
      p?.pause()
      p?.release()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one opening per mount
  }, [])

  return (
    <Animated.View exiting={FadeOut.duration(450)} style={[StyleSheet.absoluteFill, s.root]}>
      <StatusBar style="light" />
      {player ? <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} /> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Skip"
        hitSlop={12}
        onPress={onDone}
        style={({ pressed }) => [s.skip, { top: insets.top + 3 }, pressed && { opacity: 0.7 }]}
      >
        <BlurView intensity={24} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={s.skipFill} />
        <Text style={s.skipText}>Skip</Text>
        <SymbolView name="chevron.right" size={11} weight="semibold" tintColor="rgba(255,255,255,0.85)" />
      </Pressable>
    </Animated.View>
  )
}

const s = StyleSheet.create({
  root: { backgroundColor: '#000', zIndex: 100 },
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
