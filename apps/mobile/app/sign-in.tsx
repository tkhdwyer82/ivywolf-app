// apps/mobile/app/sign-in.tsx
// Sign in (P1, Figma 3189:3245). Full-bleed backdrop (the desert-quarry film once it's added, its still until then)
// under a 10 % dim, the white IVY mark in the middle, and three 247 × 36 buttons near the foot: Continue with Apple
// (ink), Continue with Google (white, hairline), Continue with email (outline) and the Terms line.
// Apple and Google go through Clerk's SSO (they must be switched on in the Clerk dashboard). Email opens the email-code
// form over the same backdrop: an existing account gets a sign-in code, a new email gets a sign-up code.

import { useEffect, useState } from 'react'
import { ActivityIndicator, AppState, KeyboardAvoidingView, Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { isClerkAPIResponseError, useSignIn, useSignUp, useSSO } from '@clerk/clerk-expo'
import { Image } from 'expo-image'
import * as AuthSession from 'expo-auth-session'
import * as WebBrowser from 'expo-web-browser'
import { StatusBar } from 'expo-status-bar'
import { SymbolView } from 'expo-symbols'
import { createVideoPlayer, VideoView, type VideoPlayer, type VideoSource } from 'expo-video'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { color, space, type } from '@/lib/theme'
import { font } from '@/components/onboarding/kit'

WebBrowser.maybeCompleteAuthSession()

const STILL = require('@/assets/onboarding/signin-still.jpg')
const LOGO = require('@/assets/onboarding/ivy-logo.png')
const GOOGLE_G = require('@/assets/onboarding/google-g.png')
/** Tim's sign-in film (ivy-corner-clean, 26 Dec, 6 s): the figure by the building; loops behind the buttons. */
const SIGNIN_FILM: VideoSource | null = require('@/assets/onboarding/signin.mp4')
const TERMS = 'https://ivywolf.com.au/terms'
const PRIVACY = 'https://ivywolf.com.au/privacy'

const P1 = { ink: '#1C1C1F', cream: '#F4F2ED', line: '#DED9D4' } as const

type Step = { kind: 'choose' } | { kind: 'email' } | { kind: 'code'; mode: 'sign-in' | 'sign-up' }

export default function SignIn() {
  const signIn = useSignIn()
  const signUp = useSignUp()
  const { startSSOFlow } = useSSO()
  const insets = useSafeAreaInsets()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState<Step>({ kind: 'choose' })
  const [ssoBusy, setSsoBusy] = useState<'apple' | 'google' | null>(null)
  const [player, setPlayer] = useState<VideoPlayer | null>(null)

  // Warm the browser so the Apple / Google sheet opens quickly (Android); the film loops muted behind everything.
  useEffect(() => {
    WebBrowser.warmUpAsync().catch(() => {})
    let p: VideoPlayer | null = null
    if (SIGNIN_FILM) {
      p = createVideoPlayer(SIGNIN_FILM)
      p.muted = true
      p.loop = true
      p.audioMixingMode = 'mixWithOthers'
      p.play()
      setPlayer(p)
    }
    // Back from Apple / Google sign-in or another app: keep the film moving.
    const wake = AppState.addEventListener('change', (state) => state === 'active' && p?.play())
    return () => {
      wake.remove()
      WebBrowser.coolDownAsync().catch(() => {})
      if (p) {
        p.pause()
        p.release()
      }
    }
  }, [])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const message = (e: unknown) =>
    isClerkAPIResponseError(e) ? e.errors[0]?.longMessage ?? e.errors[0]?.message : 'Something went wrong'

  async function sendCode() {
    if (!signIn.isLoaded || !signUp.isLoaded) return
    setBusy(true)
    setError(null)
    try {
      const attempt = await signIn.signIn.create({ identifier: email.trim() })
      const factor = attempt.supportedFirstFactors?.find((f) => f.strategy === 'email_code')
      if (!factor || factor.strategy !== 'email_code') throw new Error('Email code sign-in is not enabled')
      await signIn.signIn.prepareFirstFactor({ strategy: 'email_code', emailAddressId: factor.emailAddressId })
      setStep({ kind: 'code', mode: 'sign-in' })
    } catch (e) {
      // No account for this email yet: sign up with the same code flow.
      if (isClerkAPIResponseError(e) && e.errors[0]?.code === 'form_identifier_not_found') {
        try {
          await signUp.signUp.create({ emailAddress: email.trim() })
          await signUp.signUp.prepareEmailAddressVerification({ strategy: 'email_code' })
          setStep({ kind: 'code', mode: 'sign-up' })
        } catch (e2) {
          setError(message(e2))
        }
      } else {
        setError(e instanceof Error && !isClerkAPIResponseError(e) ? e.message : message(e))
      }
    } finally {
      setBusy(false)
    }
  }

  async function sso(provider: 'apple' | 'google') {
    if (ssoBusy) return
    setSsoBusy(provider)
    setError(null)
    try {
      const { createdSessionId, setActive } = await startSSOFlow({
        strategy: provider === 'apple' ? 'oauth_apple' : 'oauth_google',
        redirectUrl: AuthSession.makeRedirectUri({ scheme: 'ivywolf', path: 'sso-callback' }),
      })
      if (createdSessionId && setActive) await setActive({ session: createdSessionId })
      // No session and no error: she closed the sheet. Nothing to say.
    } catch (e) {
      setError(message(e))
    } finally {
      setSsoBusy(null)
    }
  }

  async function verify() {
    if (!signIn.isLoaded || !signUp.isLoaded || step.kind !== 'code') return
    setBusy(true)
    setError(null)
    try {
      if (step.mode === 'sign-in') {
        const done = await signIn.signIn.attemptFirstFactor({ strategy: 'email_code', code: code.trim() })
        if (done.status === 'complete') await signIn.setActive({ session: done.createdSessionId })
        else setError(`That code did not finish signing in (${done.status})`)
      } else {
        const done = await signUp.signUp.attemptEmailAddressVerification({ code: code.trim() })
        if (done.status === 'complete') await signUp.setActive({ session: done.createdSessionId })
        else if (done.missingFields.length)
          // The Clerk instance requires fields this screen doesn't collect (e.g. password) — fix it in the dashboard.
          setError(`Sign-up needs ${done.missingFields.join(', ')}, which this app doesn't collect`)
        else setError(`That code did not finish creating your account (${done.status})`)
      }
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }

  const backdrop = (
    <>
      <Image source={STILL} style={StyleSheet.absoluteFill} contentFit="cover" />
      {player ? <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} /> : null}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.10)' }]} />
    </>
  )

  if (step.kind === 'choose') {
    return (
      <View style={styles.root}>
        <StatusBar style="dark" />
        {backdrop}
        <View style={styles.logoWrap} pointerEvents="none">
          <Image source={LOGO} style={styles.logo} contentFit="contain" accessibilityLabel="IVY" />
        </View>
        <View style={[styles.choices, { paddingBottom: insets.bottom + 24 }]}>
          {error ? <Text style={styles.ssoError}>{error}</Text> : null}
          <Pressable
            accessibilityRole="button"
            onPress={() => sso('apple')}
            style={({ pressed }) => [styles.choice, styles.apple, pressed && styles.pressed]}
          >
            {ssoBusy === 'apple' ? (
              <ActivityIndicator color={P1.cream} />
            ) : (
              <>
                <SymbolView name="apple.logo" size={14} tintColor={P1.cream} />
                <Text style={[styles.choiceText, { color: P1.cream }]}>Continue with Apple</Text>
              </>
            )}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => sso('google')}
            style={({ pressed }) => [styles.choice, styles.google, pressed && styles.pressed]}
          >
            {ssoBusy === 'google' ? (
              <ActivityIndicator color={P1.ink} />
            ) : (
              <>
                <Image source={GOOGLE_G} style={styles.icon} contentFit="contain" />
                <Text style={styles.choiceText}>Continue with Google</Text>
              </>
            )}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setError(null)
              setStep({ kind: 'email' })
            }}
            style={({ pressed }) => [styles.choice, styles.emailChoice, pressed && styles.pressed]}
          >
            <SymbolView name="envelope" size={14} tintColor={P1.ink} />
            <Text style={styles.choiceText}>Continue with email</Text>
          </Pressable>
          <Text style={styles.terms}>
            By continuing you agree to the{' '}
            <Text style={styles.link} onPress={() => Linking.openURL(TERMS)}>
              Terms
            </Text>{' '}
            and{' '}
            <Text style={styles.link} onPress={() => Linking.openURL(PRIVACY)}>
              Privacy
            </Text>
            .
          </Text>
        </View>
      </View>
    )
  }

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      {backdrop}
      <KeyboardAvoidingView behavior="padding" style={styles.screen}>
        <View style={[styles.body, { paddingBottom: insets.bottom + 24 }]}>
          <View style={styles.sheet}>
            <Text style={type.title}>{step.kind === 'email' ? 'Continue with email' : 'Check your email'}</Text>

            {step.kind === 'email' ? (
              <TextInput
                style={styles.input}
                placeholder="you@example.com"
                placeholderTextColor={color.unsure}
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                autoFocus
                value={email}
                onChangeText={setEmail}
                onSubmitEditing={sendCode}
              />
            ) : (
              <>
                <Text style={type.meta}>We sent a code to {email.trim()}</Text>
                <TextInput
                  style={styles.input}
                  placeholder="6-digit code"
                  placeholderTextColor={color.unsure}
                  keyboardType="number-pad"
                  autoComplete="one-time-code"
                  autoFocus
                  value={code}
                  onChangeText={setCode}
                  onSubmitEditing={verify}
                />
              </>
            )}

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <Pressable
              style={({ pressed }) => [styles.button, pressed && { opacity: 0.8 }]}
              onPress={step.kind === 'email' ? sendCode : verify}
              disabled={busy}
              accessibilityRole="button"
            >
              {busy ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>{step.kind === 'email' ? 'Send code' : 'Continue'}</Text>
              )}
            </Pressable>

            <Pressable
              onPress={() => {
                setError(null)
                setCode('')
                setStep(step.kind === 'code' ? { kind: 'email' } : { kind: 'choose' })
              }}
            >
              <Text style={[type.meta, styles.back]}>{step.kind === 'code' ? 'Use a different email' : 'Back'}</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: P1.cream },
  // The mark sits on the screen's centre line, as in Figma (62 × 22 at y 414 of 852); the PNG carries its soft shadow.
  logoWrap: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  logo: { width: 90, height: 51 },
  choices: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', gap: 9 },
  choice: {
    width: 247,
    height: 36,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  apple: { backgroundColor: P1.ink },
  google: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: P1.line },
  emailChoice: { borderWidth: 1, borderColor: 'rgba(28,28,31,0.6)' },
  pressed: { opacity: 0.85 },
  icon: { width: 14, height: 14 },
  choiceText: { fontFamily: font.medium, fontSize: 13, color: P1.ink },
  terms: { marginTop: 11, fontFamily: font.regular, fontSize: 10, color: 'rgba(28,28,31,0.8)' },
  link: { textDecorationLine: 'underline' },
  ssoError: { color: color.accent, fontSize: 13, marginBottom: 4, paddingHorizontal: 40, textAlign: 'center' },
  screen: { flex: 1 },
  body: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: space.l },
  sheet: { backgroundColor: P1.cream, borderRadius: 24, padding: space.xl, gap: space.m },
  input: {
    backgroundColor: color.card,
    borderColor: color.line,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: space.l,
    paddingVertical: 14,
    fontSize: 17,
    color: color.ink,
  },
  error: { color: color.accent, fontSize: 14 },
  button: {
    backgroundColor: color.ink,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: space.s,
  },
  buttonText: { color: '#fff', fontFamily: font.medium, fontSize: 15 },
  back: { textAlign: 'center', marginTop: space.m },
})
