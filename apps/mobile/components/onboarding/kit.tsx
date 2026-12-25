// apps/mobile/components/onboarding/kit.tsx
// Shared pieces for the first-run screens (Figma ONBOARDING 3282:3381): the cream page, the step label, the title
// block and the ink Continue bar. Type stays SF Pro (lib/theme), with Menlo for the step label and the dream gate's
// typewriter line in place of Figma's Space Mono.

import type { ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

export const ob = {
  cream: '#F4F2ED',
  ink: '#1C1C1F',
  muted: '#7A766E',
  line: '#DED9D4',
  white: '#FFFFFF',
  sand: '#F5EBDC',
  mono: 'Menlo',
} as const

export function Page({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets()
  return <View style={[s.page, { paddingTop: insets.top + 44, paddingBottom: insets.bottom + 16 }]}>{children}</View>
}

export function Step({ label }: { label: string }) {
  return <Text style={s.step}>{label}</Text>
}

export function Title({ title, sub }: { title: string; sub?: string }) {
  return (
    <View style={s.titleBlock}>
      <Text style={s.title}>{title}</Text>
      {sub ? <Text style={s.sub}>{sub}</Text> : null}
    </View>
  )
}

export function PrimaryButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      onPress={disabled ? undefined : onPress}
      style={({ pressed }) => [s.button, disabled && s.buttonOff, pressed && !disabled && { opacity: 0.85 }]}
    >
      <Text style={s.buttonText}>{label}</Text>
    </Pressable>
  )
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: ob.cream, paddingHorizontal: 20 },
  step: { fontFamily: ob.mono, fontSize: 10, letterSpacing: 1.6, color: ob.muted, marginBottom: 10 },
  titleBlock: { marginBottom: 20 },
  title: { fontSize: 30, fontWeight: '500', letterSpacing: -0.6, color: ob.ink, lineHeight: 36 },
  sub: { fontSize: 15, lineHeight: 21, color: ob.muted, marginTop: 8 },
  button: { height: 52, borderRadius: 16, backgroundColor: ob.ink, alignItems: 'center', justifyContent: 'center' },
  buttonOff: { opacity: 0.35 },
  buttonText: { color: ob.white, fontSize: 16, fontWeight: '600' },
})
