// apps/mobile/app/reset-onboarding.tsx
// Testing only: open ivywolf://reset-onboarding (e.g. from Notes or Safari on the test phone) to clear the first-run
// state. The intro film and every setup screen then show again, from wherever she is (signed in or not).

import { useEffect } from 'react'
import { router } from 'expo-router'
import { resetOnboarding } from '@/lib/onboarding'

export default function ResetOnboarding() {
  useEffect(() => {
    resetOnboarding()
    router.replace('/')
  }, [])
  return null
}
