// apps/mobile/components/onboarding/kit.tsx
// Shared pieces for the first-run screens (Figma ONBOARDING 3282:3381): the cream page, the step label, the title
// block and the ink Continue bar. Type is Figma's: Space Grotesk and Space Mono (assets/fonts, loaded in
// app/_layout.tsx). Each weight is its own family, so styles set fontFamily and never fontWeight.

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
  mono: 'SpaceMono-Regular',
} as const

/** Figma's type: Space Grotesk Regular / Medium / Bold and Space Mono Regular / Bold. */
export const font = {
  regular: 'SpaceGrotesk-Regular',
  medium: 'SpaceGrotesk-Medium',
  bold: 'SpaceGrotesk-Bold',
  mono: 'SpaceMono-Regular',
  monoBold: 'SpaceMono-Bold',
} as const

/** The files behind `font`, for useFonts in app/_layout.tsx. */
export const FONT_FILES = {
  'SpaceGrotesk-Regular': require('@/assets/fonts/SpaceGrotesk-Regular.ttf'),
  'SpaceGrotesk-Medium': require('@/assets/fonts/SpaceGrotesk-Medium.ttf'),
  'SpaceGrotesk-Bold': require('@/assets/fonts/SpaceGrotesk-Bold.ttf'),
  'SpaceMono-Regular': require('@/assets/fonts/SpaceMono-Regular.ttf'),
  'SpaceMono-Bold': require('@/assets/fonts/SpaceMono-Bold.ttf'),
}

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
  step: { fontFamily: font.mono, fontSize: 10, letterSpacing: 0.8, color: ob.muted, marginBottom: 10 },
  titleBlock: { marginBottom: 20 },
  title: { fontFamily: font.medium, fontSize: 30, letterSpacing: -0.45, color: ob.ink, lineHeight: 36 },
  sub: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: ob.muted, marginTop: 8 },
  button: { height: 52, borderRadius: 16, backgroundColor: ob.ink, alignItems: 'center', justifyContent: 'center' },
  buttonOff: { opacity: 0.35 },
  buttonText: { color: ob.white, fontFamily: font.medium, fontSize: 15 },
})
