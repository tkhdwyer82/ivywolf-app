// apps/mobile/components/Nav.tsx
// The tabs (Figma F1 "Tabs · Home Explore Profile" 3163:3746, 27 Dec): three white 48 pt squares, 8 apart, centred
// over the bottom — Home (house), Explore (compass), Profile (her photo). The selected room's glyph goes heavy.
// Recording moved off the bar: Home's + opens Add to Ivy, whose first option is Talk (app/add.tsx). Ivy Mini is reached
// from there too. The previous bar (Home · Explore · ⊕ · Mini) is archived in components/archive/NavV4.tsx.

import { Pressable, StyleSheet, View } from 'react-native'
import { router } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { useUser } from '@clerk/clerk-expo'
import { colour, size } from '@ivywolf/ui'
import { BAR_BOTTOM } from '@/components/ActionBar'
import { AvatarInitials } from '@/components/AvatarInitials'

const TILE = 48
const GAP = 8
const R = 14
const SHADOW = { shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 7, shadowOffset: { width: 0, height: 4 } } as const

export type Room = 'home' | 'explore' | 'profile' | 'mini'

/**
 * @param room     which room is selected
 * @param listening kept for callers; the bar no longer has a record button to show it on
 * @param onHome   Home tapped while on Home: back to All, at the top (lib/backToTop.ts). From any other room
 *                 Home just switches — no reload.
 */
export function Nav({ room, onHome }: { room: Room; listening?: boolean; onHome?: () => void }) {
  const { user } = useUser()

  const goHome = () => {
    if (room === 'home') return onHome?.()
    router.dismissTo('/')
  }

  return (
    <View style={styles.bar} pointerEvents="box-none">
      <Pressable onPress={goHome} style={({ pressed }) => [styles.tile, pressed && styles.pressed]} accessibilityRole="tab" accessibilityLabel="Home" accessibilityState={{ selected: room === 'home' }} testID="nav-home">
        <SymbolView name={room === 'home' ? 'house.fill' : 'house'} size={22} tintColor={colour.Ink} />
      </Pressable>
      <Pressable
        onPress={() => room !== 'explore' && router.push('/explore')}
        style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
        accessibilityRole="tab"
        accessibilityLabel="Explore"
        accessibilityState={{ selected: room === 'explore' }}
        testID="nav-explore"
      >
        <SymbolView name="safari" size={22} weight={room === 'explore' ? 'bold' : 'regular'} tintColor={colour.Ink} />
      </Pressable>
      <Pressable
        onPress={() => room !== 'profile' && router.push('/profile')}
        style={({ pressed }) => [styles.tile, pressed && styles.pressed, room === 'profile' && styles.on]}
        accessibilityRole="tab"
        accessibilityLabel="Profile"
        accessibilityState={{ selected: room === 'profile' }}
        testID="nav-profile"
      >
        <AvatarInitials name={user?.fullName ?? user?.firstName ?? user?.primaryEmailAddress?.emailAddress} uri={user?.hasImage ? user.imageUrl : null} size={28} />
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    alignSelf: 'center',
    bottom: BAR_BOTTOM + (size['bar-h'] - TILE) / 2,
    flexDirection: 'row',
    gap: GAP,
  },
  tile: {
    width: TILE,
    height: TILE,
    borderRadius: R,
    borderCurve: 'continuous',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW,
  },
  on: { borderWidth: 1.5, borderColor: colour.Ink },
  pressed: { transform: [{ scale: 0.96 }] },
})
