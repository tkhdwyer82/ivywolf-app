// apps/mobile/app/onboarding/permissions.tsx
// Three quick yeses (P3, Figma 3189:3277). Step 2 of 2: Microphone, Photos, Notifications, each a white row with a
// switch. A switch shows what iOS has granted; turning one on asks iOS. If iOS can no longer ask (she said no before),
// it opens Settings. Continue never blocks: she can say yes later when a feature needs it.

import { useCallback, useEffect, useState } from 'react'
import { Linking, StyleSheet, Switch, Text, View } from 'react-native'
import { router } from 'expo-router'
import { getRecordingPermissionsAsync, requestRecordingPermissionsAsync } from 'expo-audio'
import * as ImagePicker from 'expo-image-picker'
import { font, ob, Page, PrimaryButton, Step, Title } from '@/components/onboarding/kit'
import { markPermissionsSeen } from '@/lib/onboarding'

type Key = 'mic' | 'photos' | 'notifications'
type Perm = { granted: boolean; canAskAgain: boolean }

const notifications = () => import('expo-notifications')

const CHECK: Record<Key, () => Promise<Perm>> = {
  mic: () => getRecordingPermissionsAsync(),
  photos: () => ImagePicker.getMediaLibraryPermissionsAsync(),
  notifications: async () => (await notifications()).getPermissionsAsync(),
}
const ASK: Record<Key, () => Promise<Perm>> = {
  mic: () => requestRecordingPermissionsAsync(),
  photos: () => ImagePicker.requestMediaLibraryPermissionsAsync(),
  notifications: async () => (await notifications()).requestPermissionsAsync(),
}

const ROWS: { key: Key; title: string; why: string }[] = [
  { key: 'mic', title: 'Microphone', why: 'To capture your voice notes and meetings' },
  { key: 'photos', title: 'Photos', why: 'To add your own inspiration to ideas' },
  { key: 'notifications', title: 'Notifications', why: 'Ivy nudges you 3 days before a due date' },
]

export default function Permissions() {
  const [perms, setPerms] = useState<Partial<Record<Key, Perm>>>({})

  const refresh = useCallback(async () => {
    const next: Partial<Record<Key, Perm>> = {}
    for (const { key } of ROWS) {
      try {
        next[key] = await CHECK[key]()
      } catch {
        next[key] = { granted: false, canAskAgain: true }
      }
    }
    setPerms(next)
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  async function toggle(key: Key, on: boolean) {
    const p = perms[key]
    if (!on || p?.granted) {
      // iOS permissions can only be turned off in Settings.
      if (p?.granted) Linking.openSettings()
      return
    }
    if (p && !p.canAskAgain) {
      Linking.openSettings()
      return
    }
    try {
      const r = await ASK[key]()
      setPerms((prev) => ({ ...prev, [key]: r }))
    } catch {
      refresh()
    }
  }

  return (
    <Page>
      <Step label="STEP 2 OF 2" />
      <Title title="Three quick yeses" sub="Ivy only listens when you ask it to." />
      <View style={s.rows}>
        {ROWS.map((r) => (
          <View key={r.key} style={s.row}>
            <View style={s.rowText}>
              <Text style={s.rowTitle}>{r.title}</Text>
              <Text style={s.rowWhy}>{r.why}</Text>
            </View>
            <Switch
              accessibilityLabel={r.title}
              value={!!perms[r.key]?.granted}
              onValueChange={(on) => toggle(r.key, on)}
              trackColor={{ false: ob.line, true: ob.ink }}
              ios_backgroundColor={ob.line}
            />
          </View>
        ))}
      </View>
      <View style={{ flex: 1 }} />
      <PrimaryButton
        label="Continue"
        onPress={() => {
          markPermissionsSeen()
          router.push('/onboarding/dream')
        }}
      />
    </Page>
  )
}

const s = StyleSheet.create({
  rows: { gap: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ob.white,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: ob.line,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  rowText: { flex: 1, paddingRight: 12 },
  rowTitle: { fontFamily: font.medium, fontSize: 16, color: ob.ink },
  rowWhy: { fontFamily: font.regular, fontSize: 12, color: ob.muted, marginTop: 3 },
})
