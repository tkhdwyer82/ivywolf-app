// apps/mobile/components/onboarding/DreamBackdrop.tsx
// The dream gate's background (D0–D2): the cave film, muted and looping. The typewriter line is part of the film
// (Figma, 25 Dec), so the app only types it itself while the film isn't added yet (DREAM_FILM below); until then a
// warm sand-to-dusk gradient stands in, so the screens still read right.

import { useCallback, useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { useFocusEffect } from 'expo-router'
import { createVideoPlayer, VideoView, type VideoPlayer, type VideoSource } from 'expo-video'
import { font, ob } from './kit'

/** Drop the cave film in assets/onboarding/dream-gate.mp4 and set: const DREAM_FILM: VideoSource | null = require('@/assets/onboarding/dream-gate.mp4') */
const DREAM_FILM: VideoSource | null = null

export const GATE_LINE =
  '18th January 2027 - Ivy was born. It started with a key and a door. A dream and meaning is the key. On the other side of the door is a map to a future self...'

/** True once the cave film is in: the film carries the typewriter line, so the app doesn't draw its own. */
export const FILM_HAS_LINE = DREAM_FILM !== null

export function DreamBackdrop({ dim = 0 }: { dim?: number }) {
  const [player, setPlayer] = useState<VideoPlayer | null>(null)

  useFocusEffect(
    useCallback(() => {
      if (!DREAM_FILM) return
      const p = createVideoPlayer(DREAM_FILM)
      p.muted = true
      p.loop = true
      p.audioMixingMode = 'mixWithOthers'
      p.play()
      setPlayer(p)
      return () => {
        setPlayer(null)
        p.pause()
        p.release()
      }
    }, []),
  )

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={['#6B5440', '#B89878', '#E8D6BC']} style={StyleSheet.absoluteFill} />
      {player ? <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} /> : null}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(20,14,8,${0.18 + dim})` }]} />
    </View>
  )
}

/** The line types itself out once, a character at a time, with a block cursor. */
export function Typewriter({ text = GATE_LINE, faded = false }: { text?: string; faded?: boolean }) {
  if (FILM_HAS_LINE) return null
  return <TypedLine text={text} faded={faded} />
}

function TypedLine({ text, faded }: { text: string; faded: boolean }) {
  const [n, setN] = useState(faded ? text.length : 0)
  useEffect(() => {
    if (n >= text.length) return
    const t = setTimeout(() => setN((x) => x + 1), 32)
    return () => clearTimeout(t)
  }, [n, text])
  return (
    <Text style={[tw.line, faded && { opacity: 0.45 }]} accessibilityLabel={text}>
      {text.slice(0, n)}
      <Text style={tw.cursor}>█</Text>
    </Text>
  )
}

const tw = StyleSheet.create({
  line: { fontFamily: font.monoBold, fontSize: 16, lineHeight: 23, color: ob.sand, textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 6 },
  cursor: { color: ob.sand, opacity: 0.85 },
})
