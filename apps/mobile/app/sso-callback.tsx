// apps/mobile/app/sso-callback.tsx
// Where Apple / Google sign-in hands back (ivywolf://sso-callback). The auth session in app/sign-in.tsx normally
// catches it; if the link opens the app instead, this blank screen avoids an "unmatched route" while the guards in
// app/_layout.tsx move her on.

import * as WebBrowser from 'expo-web-browser'

WebBrowser.maybeCompleteAuthSession()

export default function SsoCallback() {
  return null
}
