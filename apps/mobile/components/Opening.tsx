// apps/mobile/components/Opening.tsx
// The opening (lib/openings.ts): over everything, a short film plays and the line types in near its end, in the
// gate's mono type; when the film ends — or she taps — it fades away to wherever the app was going.

import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { createVideoPlayer, VideoView, type VideoPlayer } from 'expo-video'
import Animated, { FadeOut } from 'react-native-reanimated'
import { font } from '@/components/onboarding/kit'
import { takeNextOpening } from '@/lib/openings'

const LINE_AFTER_MS = 1400
const TYPE_MS = 45
const HOLD_AFTER_LINE_MS = 1200
const MAX_MS = 8000

export function Opening({ onDone }: { onDone: () => void }) {
  const [player, setPlayer] = useState<VideoPlayer | null>(null)
  const [line, setLine] = useState('')
  const [typed, setTyped] = useState(0)

  useEffect(() => {
    let p: VideoPlayer | null = null
    let gone = false
    const timers: ReturnType<typeof setTimeout>[] = []
    takeNextOpening().then(({ film, line: l }) => {
      if (gone) return
      p = createVideoPlayer(film.source)
      p.muted = true
      p.loop = false
      p.audioMixingMode = 'mixWithOthers'
      p.addListener('playToEnd', () => timers.push(setTimeout(onDone, 250)))
      p.play()
      setPlayer(p)
      setLine(l)
      timers.push(setTimeout(() => setTyped(1), LINE_AFTER_MS))
      // Never hold her up: whatever happens to the film, the opening is gone by MAX_MS.
      timers.push(setTimeout(onDone, Math.max(MAX_MS, LINE_AFTER_MS + l.length * TYPE_MS + HOLD_AFTER_LINE_MS)))
    }, onDone)
    return () => {
      gone = true
      timers.forEach(clearTimeout)
      p?.pause()
      p?.release()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one opening per mount
  }, [])

  useEffect(() => {
    if (typed === 0 || typed >= line.length) return
    const t = setTimeout(() => setTyped((n) => n + 1), TYPE_MS)
    return () => clearTimeout(t)
  }, [typed, line])

  return (
    <Animated.View exiting={FadeOut.duration(450)} style={[StyleSheet.absoluteFill, s.root]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onDone} accessibilityRole="button" accessibilityLabel="Skip">
        {player ? <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} /> : null}
        <View style={s.lineWrap} pointerEvents="none">
          {typed > 0 ? (
            <Text style={s.line} accessibilityLabel={line}>
              {line.slice(0, typed)}
              <Text style={{ opacity: 0.8 }}>█</Text>
            </Text>
          ) : null}
        </View>
      </Pressable>
    </Animated.View>
  )
}

const s = StyleSheet.create({
  root: { backgroundColor: '#000', zIndex: 100 },
  lineWrap: { position: 'absolute', left: 28, right: 28, bottom: '18%' },
  line: { fontFamily: font.monoBold, fontSize: 17, lineHeight: 24, color: '#EAF5EE', textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 8 },
})
