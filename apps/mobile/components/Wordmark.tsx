// apps/mobile/components/Wordmark.tsx
// The IVY logo in Home's logo row (Figma F1c "IVY logo (new)" 3122:3416, assets/figma/f1-logo.svg). Holding it opens the Ivy library test screen (inspiration
// demo, app/inspiration) — deliberately hidden: no hint, no change to how it looks, and a tap does nothing.

import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { router } from 'expo-router'
import * as Haptics from 'expo-haptics'
import { colour } from '@ivywolf/ui'
import { useOnboarding } from '@/lib/onboarding'
import { font } from '@/components/onboarding/kit'

export const LIBRARY_HOLD_MS = 600

export function Wordmark() {
  return (
    <Pressable
      onLongPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {})
        router.push('/inspiration')
      }}
      delayLongPress={LIBRARY_HOLD_MS}
      testID="wordmark"
      accessibilityLabel="IVY"
    >
      <View style={styles.row}>
        <Image source={require('@/assets/figma/f1-logo.svg')} style={styles.logo} contentFit="contain" />
        {/* AFP (2999:2846): "Pro" beside the mark while the Profile switch is on Pro. */}
        {useOnboarding().state.use === 'pro' ? <Text style={styles.mode}>Pro</Text> : null}
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  logo: { width: 67, height: 24 },
  mode: { fontFamily: font.medium, fontSize: 13, color: colour.Ink, marginBottom: 2 },
})
