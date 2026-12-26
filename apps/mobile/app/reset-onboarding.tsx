// apps/mobile/app/reset-onboarding.tsx
// Testing only: open ivywolf://reset-onboarding (e.g. from Safari on the test phone) to start first run again from
// the very top: it clears the first-run state and signs out, so the order is the real one — P0 intro → P1 sign-in →
// P2 → P3 → the dream gate → Home.

import { useEffect } from 'react'
import { router } from 'expo-router'
import { useAuth } from '@clerk/clerk-expo'
import { resetOnboarding } from '@/lib/onboarding'

export default function ResetOnboarding() {
  const { isLoaded, isSignedIn, signOut } = useAuth()
  useEffect(() => {
    if (!isLoaded) return
    resetOnboarding()
    ;(isSignedIn ? signOut() : Promise.resolve()).catch(() => {}).finally(() => router.replace('/'))
  }, [isLoaded, isSignedIn, signOut])
  return null
}
