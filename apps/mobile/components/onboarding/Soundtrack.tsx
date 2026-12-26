// apps/mobile/components/onboarding/Soundtrack.tsx
// The setup soundtrack (Figma P2 layer "SOUND · drop setup_soundtrack.mp4 here"): Tim's track under "How will you
// use Ivy?" (P2) and the permissions screen (P3), carried across both without restarting. It fades out as the dream
// gate opens — D0 has its own sound (the cave story film). Mounted once in app/_layout.tsx for all of setup and told
// when to play, so the fade has time to finish. Plays with the ring/silent switch on silent, like the films.

import { useEffect } from 'react'
import { setAudioModeAsync, useAudioPlayer, type AudioSource } from 'expo-audio'

/** Tim's track (26 Dec, 2 min 38 s, a 2 s fade in added). */
export const SETUP_SOUNDTRACK: AudioSource | null = require('@/assets/onboarding/setup-soundtrack.m4a')

const VOLUME = 0.6
const FADE_MS = 900

export function SetupSoundtrack({ on }: { on: boolean }) {
  const player = useAudioPlayer(SETUP_SOUNDTRACK)

  useEffect(() => {
    if (!SETUP_SOUNDTRACK) return
    let fade: ReturnType<typeof setInterval> | undefined
    try {
      if (on) {
        setAudioModeAsync({ playsInSilentMode: true }).catch(() => {})
        player.loop = true
        player.volume = VOLUME
        player.play()
      } else if (player.playing) {
        // Fade out over FADE_MS, then stop.
        const steps = 9
        let n = 0
        fade = setInterval(() => {
          n += 1
          try {
            player.volume = VOLUME * Math.max(0, 1 - n / steps)
            if (n >= steps) {
              player.pause()
              clearInterval(fade)
            }
          } catch {
            clearInterval(fade)
          }
        }, FADE_MS / steps)
      }
    } catch {}
    return () => clearInterval(fade)
  }, [on, player])

  return null
}
