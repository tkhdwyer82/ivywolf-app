// apps/mobile/components/onboarding/Soundtrack.tsx
// The setup soundtrack (Figma P2 layer "SOUND · drop setup_soundtrack.mp4 here"): one track that starts on "How will
// you use Ivy?" and carries on, looping, through permissions, the dream gate and the portal, then fades when setup
// ends. Mounted once in app/_layout.tsx around the setup screens, so it never restarts between them. Plays with the
// ring/silent switch on silent, like the films. While it plays, the gate's films stay muted so the two don't clash.

import { useEffect } from 'react'
import { setAudioModeAsync, useAudioPlayer, type AudioSource } from 'expo-audio'

/** Tim's track (26 Dec, 2 min 38 s, a 2 s fade in added). */
export const SETUP_SOUNDTRACK: AudioSource | null = require('@/assets/onboarding/setup-soundtrack.m4a')

export const HAS_SOUNDTRACK = SETUP_SOUNDTRACK !== null

export function SetupSoundtrack() {
  const player = useAudioPlayer(SETUP_SOUNDTRACK)
  useEffect(() => {
    if (!SETUP_SOUNDTRACK) return
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {})
    player.loop = true
    player.volume = 0.6
    player.play()
    return () => {
      try {
        player.pause()
      } catch {}
    }
  }, [player])
  return null
}
