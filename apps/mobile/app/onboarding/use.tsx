// apps/mobile/app/onboarding/use.tsx
// How will you use Ivy? (P2, Figma 3189:3257). Step 1 of 2. Two big picture cards: "Building & creating" (Creator /
// Founder) and "I mostly meet & plan" (Professional). The choice only changes what Ivy shows first; it can be switched
// in Profile. Tapping a card saves the choice and moves to permissions.
// The card pictures are Figma's (CARD_PICTURES below), at Figma's 353 × 242.

import { useEffect } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Image, type ImageSource } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { router } from 'expo-router'
import { chooseUse, getOnboarding, type UseMode } from '@/lib/onboarding'
import { font, ob, Page, Step, Title } from '@/components/onboarding/kit'

/** Figma's card photos (3189:3263, 3189:3270), exported at 2x; Tim holds the rights to use them. */
const CARD_PICTURES: Record<UseMode, ImageSource | null> = {
  creator: require('@/assets/onboarding/card-create.jpg'),
  pro: require('@/assets/onboarding/card-meet.jpg'),
}

const CARDS: { mode: UseMode; title: string; tag: string; bold: boolean; tint: [string, string] }[] = [
  { mode: 'creator', title: 'Building & creating', tag: 'CREATOR / Founder', bold: true, tint: ['#3A3128', '#1C1C1F'] },
  { mode: 'pro', title: 'I mostly meet & plan', tag: 'Professional', bold: false, tint: ['#2B3A36', '#1C1C1F'] },
]

export default function HowWillYouUse() {
  // Coming back mid-setup (the app was closed, or the door is shut): pick up where she left off.
  useEffect(() => {
    const st = getOnboarding()
    if (st.use && st.permissionsSeen) router.replace('/onboarding/dream')
    else if (st.use) router.replace('/onboarding/permissions')
  }, [])

  function pick(mode: UseMode) {
    chooseUse(mode)
    router.push('/onboarding/permissions')
  }

  return (
    <Page>
      <Step label="STEP 1 OF 2" />
      <Title title="How will you use Ivy?" sub="This only changes what Ivy shows you first. Switch any time in Profile." />
      <View style={s.cards}>
        {CARDS.map((c) => (
          <Pressable
            key={c.mode}
            accessibilityRole="button"
            accessibilityLabel={`${c.title}, ${c.tag}`}
            onPress={() => pick(c.mode)}
            style={({ pressed }) => [s.card, pressed && { transform: [{ scale: 0.98 }] }]}
          >
            {CARD_PICTURES[c.mode] ? (
              <Image source={CARD_PICTURES[c.mode]!} style={StyleSheet.absoluteFill} contentFit="cover" />
            ) : (
              <LinearGradient colors={c.tint} style={StyleSheet.absoluteFill} />
            )}
            <LinearGradient colors={['rgba(0,0,0,0.45)', 'rgba(0,0,0,0)']} style={s.shade} />
            <Text style={[s.cardTitle, { fontFamily: c.bold ? font.bold : font.medium }]}>{c.title}</Text>
            <View style={s.tag}>
              <Text style={s.tagText}>{c.tag}</Text>
            </View>
          </Pressable>
        ))}
      </View>
    </Page>
  )
}

const s = StyleSheet.create({
  cards: { gap: 12, paddingBottom: 24 },
  card: { width: '100%', aspectRatio: 353 / 242, borderRadius: 20, overflow: 'hidden', padding: 14, backgroundColor: ob.ink },
  shade: { position: 'absolute', left: 0, right: 0, top: 0, height: 110 },
  cardTitle: { color: ob.white, fontSize: 20 },
  tag: {
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: ob.ink,
  },
  tagText: { color: ob.white, fontFamily: font.monoBold, fontSize: 9, letterSpacing: 0.72 },
})
