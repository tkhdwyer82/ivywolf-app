// apps/mobile/app/onboarding/dream.tsx
// Dream gate (D0 empty 3280:3379, D1 written 3280:3393). The only question in setup: one dream that means something to
// her. It's never shown again and comes back to her in exactly a year ("365d" under the box). Next stays off until
// she's written something real (lib/onboarding canSeal), then seals it and moves to D2.

import { useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { canSeal, DREAM_DAYS, DREAM_MAX, saveDream } from '@/lib/onboarding'
import { DreamBackdrop, Typewriter } from '@/components/onboarding/DreamBackdrop'
import { ob } from '@/components/onboarding/kit'

export default function DreamGate() {
  const insets = useSafeAreaInsets()
  const [text, setText] = useState('')
  const ready = canSeal(text)

  function next() {
    if (!ready) return
    saveDream(text)
    router.replace('/onboarding/sealed')
  }

  return (
    <View style={s.root}>
      <StatusBar style="light" />
      <DreamBackdrop />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[s.body, { paddingTop: insets.top + 56 }]}>
        <Typewriter />
        <View style={s.form}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Type your dream…"
            placeholderTextColor="rgba(245,235,220,0.7)"
            multiline
            maxLength={DREAM_MAX}
            style={s.box}
            accessibilityLabel="Your dream"
          />
          <Text style={s.days}>{DREAM_DAYS}d</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !ready }}
            onPress={next}
            style={({ pressed }) => [s.next, !ready && s.nextOff, pressed && ready && { opacity: 0.85 }]}
          >
            <Text style={s.nextText}>Next →</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#2A2016' },
  body: { flex: 1, paddingHorizontal: 24 },
  form: { marginTop: 48 },
  box: {
    minHeight: 120,
    borderRadius: 16,
    padding: 14,
    paddingTop: 14,
    fontSize: 16,
    lineHeight: 22,
    color: ob.sand,
    backgroundColor: 'rgba(40,28,18,0.45)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(245,235,220,0.45)',
    textAlignVertical: 'top',
  },
  days: { fontSize: 10, color: 'rgba(245,235,220,0.7)', marginTop: 6, marginLeft: 2 },
  next: { marginTop: 22, height: 52, borderRadius: 26, backgroundColor: ob.sand, alignItems: 'center', justifyContent: 'center' },
  nextOff: { opacity: 0.45 },
  nextText: { fontSize: 16, fontWeight: '500', color: ob.ink },
})
