// apps/mobile/app/onboarding/dream.tsx
// Dream gate (D0 empty 3280:3379, D1 written 3280:3393) and the gate's weak-dream path (Figma 3523:3438).
// The only question in setup: one dream that means something to her. Next stays off until she's written something
// (lib/onboarding canSeal). A real dream seals and opens the portal (→ sealed). A dream that isn't one ("Eat a waffle
// for dinner", D1w) closes the door: X1 "That isn't a dream. The door opens again in 09:59" with a lock clock and
// "Knock when it opens" (a local notification when it reopens). From the second closure a hint shows ("Think further
// out…", X2). The door closes for 10 min → 30 min → 1 h → 1 day → 2 days → 7 days at most. When it reopens the box
// comes back with "THE DOOR IS OPEN AGAIN" (D0r). Closing the app doesn't reset it: the lock is kept on the phone.

import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { BlurView } from "expo-blur";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SymbolView } from "expo-symbols";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  canSeal,
  clock,
  closeTheDoor,
  DREAM_DAYS,
  DREAM_MAX,
  judgeDream,
  msUntilOpen,
  saveDream,
  useOnboarding,
} from "@/lib/onboarding";
import {
  DreamBackdrop,
  FILM_HAS_LINE,
  Typewriter,
} from "@/components/onboarding/DreamBackdrop";
import Animated, { FadeIn } from "react-native-reanimated";
import { font, ob } from "@/components/onboarding/kit";

const KNOCK_ID = "ivy-dream-gate-knock";

export default function DreamGate() {
  const { state } = useOnboarding();
  const [now, setNow] = useState(() => Date.now());
  const remaining = msUntilOpen(state, new Date(now));
  const closed = remaining > 0;

  // Tick once a second while the door is closed; it opens by itself when the clock reaches zero.
  useEffect(() => {
    if (!closed) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [closed]);

  return closed ? (
    <DoorClosed
      remaining={remaining}
      weakCount={state.gate.weakCount}
      lockedUntil={state.gate.lockedUntil!}
    />
  ) : (
    <DoorOpen reopened={state.gate.weakCount > 0} />
  );
}

function DoorOpen({ reopened }: { reopened: boolean }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  // First visit with the film: the story types itself out over the cave, and the form fades in when its last line
  // starts (or on a tap), at Figma's place (box top at 292 of 852). Without the film it's there from the start.
  const [shown, setShown] = useState(reopened || !FILM_HAS_LINE);
  const formTop = FILM_HAS_LINE
    ? Math.max(0, (height * 292) / 852 - (insets.top + 56))
    : 48;
  const [text, setText] = useState("");
  const ready = canSeal(text);

  function next() {
    if (!ready) return;
    if (judgeDream(text) === "weak") {
      closeTheDoor();
      setText("");
      return;
    }
    saveDream(text);
    router.replace("/onboarding/sealed");
  }

  return (
    <View style={s.root}>
      <StatusBar style="light" />
      <DreamBackdrop story={!reopened} onLastLine={() => setShown(true)} />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={[s.body, { paddingTop: insets.top + 56 }]}
      >
        <Typewriter />
        {shown ? (
          <Animated.View
            entering={FadeIn.duration(600)}
            style={[s.form, { marginTop: formTop }]}
          >
            {reopened ? (
              <Text style={s.again}>THE DOOR IS OPEN AGAIN</Text>
            ) : null}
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
              style={({ pressed }) => [
                s.next,
                !ready && s.nextOff,
                pressed && ready && { opacity: 0.85 },
              ]}
            >
              <Text style={[s.nextText, !ready && { color: ob.sand }]}>
                Next →
              </Text>
            </Pressable>
          </Animated.View>
        ) : null}
      </KeyboardAvoidingView>
      {!shown ? (
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => setShown(true)}
          accessibilityRole="button"
          accessibilityLabel="Skip to your dream"
        />
      ) : null}
    </View>
  );
}

function DoorClosed({
  remaining,
  weakCount,
  lockedUntil,
}: {
  remaining: number;
  weakCount: number;
  lockedUntil: string;
}) {
  const insets = useSafeAreaInsets();
  const [knock, setKnock] = useState<"idle" | "set" | "off">("idle");
  const line =
    weakCount > 1
      ? "Still not a dream. The door opens again in"
      : "That isn’t a dream. The door opens again in";

  async function knockWhenOpen() {
    try {
      const N = await import("expo-notifications");
      const perm = await N.getPermissionsAsync();
      const ok =
        perm.granted ||
        (perm.canAskAgain && (await N.requestPermissionsAsync()).granted);
      if (!ok) {
        setKnock("off");
        return;
      }
      await N.cancelScheduledNotificationAsync(KNOCK_ID).catch(() => {});
      await N.scheduleNotificationAsync({
        identifier: KNOCK_ID,
        content: {
          title: "The door is open again",
          body: "Bring a dream that means something.",
        },
        trigger: {
          type: N.SchedulableTriggerInputTypes.DATE,
          date: new Date(lockedUntil),
        },
      });
      setKnock("set");
    } catch {
      setKnock("off");
    }
  }

  return (
    <View style={s.root}>
      <StatusBar style="light" />
      <DreamBackdrop dim={0.62} />
      <View style={[s.closedBody, { paddingBottom: insets.bottom + 24 }]}>
        <Typewriter key={line} text={line} />
        <View
          style={s.lock}
          accessibilityLabel={`The door opens again in ${clock(remaining)}`}
        >
          <BlurView
            intensity={20}
            tint="dark"
            style={StyleSheet.absoluteFill}
          />
          <SymbolView name="lock" size={14} tintColor={ob.sand} />
          <Text style={s.lockClock}>{clock(remaining)}</Text>
        </View>
        {weakCount > 1 ? (
          <Text style={s.hint}>
            Think further out. What would change your life in a year?
          </Text>
        ) : null}
      </View>
      <View style={[s.knockWrap, { paddingBottom: insets.bottom + 24 }]}>
        <Pressable
          accessibilityRole="button"
          onPress={knock === "idle" ? knockWhenOpen : undefined}
          style={({ pressed }) => [
            s.knock,
            pressed && knock === "idle" && { opacity: 0.8 },
          ]}
        >
          <SymbolView
            name={knock === "set" ? "bell.fill" : "bell"}
            size={14}
            tintColor={ob.sand}
          />
          <Text style={s.knockText}>
            {knock === "set"
              ? "Ivy will knock when it opens"
              : knock === "off"
                ? "Turn on notifications in Settings"
                : "Knock when it opens"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#2A2016" },
  body: { flex: 1, paddingHorizontal: 24 },
  form: { marginTop: 48 },
  again: {
    fontFamily: font.mono,
    fontSize: 11,
    letterSpacing: 0.88,
    color: ob.sand,
    marginBottom: 8,
    marginLeft: 2,
  },
  box: {
    minHeight: 120,
    borderRadius: 16,
    padding: 14,
    paddingTop: 14,
    fontFamily: font.regular,
    fontSize: 17,
    lineHeight: 23,
    color: ob.sand,
    backgroundColor: "rgba(40,28,18,0.45)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(245,235,220,0.45)",
    textAlignVertical: "top",
  },
  days: {
    fontFamily: font.mono,
    fontSize: 10,
    color: "rgba(245,235,220,0.7)",
    marginTop: 6,
    marginLeft: 2,
  },
  next: {
    marginTop: 22,
    height: 52,
    borderRadius: 26,
    backgroundColor: ob.sand,
    alignItems: "center",
    justifyContent: "center",
  },
  nextOff: {
    backgroundColor: "rgba(245,235,220,0.12)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(245,235,220,0.5)",
  },
  nextText: { fontFamily: font.medium, fontSize: 16, color: ob.ink },
  closedBody: { flex: 1, justifyContent: "center", paddingHorizontal: 24 },
  lock: {
    alignSelf: "flex-start",
    marginTop: 22,
    height: 58,
    paddingHorizontal: 20,
    borderRadius: 29,
    overflow: "hidden",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: "rgba(245,235,220,0.35)",
    backgroundColor: "rgba(245,235,220,0.06)",
  },
  lockClock: { fontFamily: font.monoBold, fontSize: 26, color: ob.sand },
  hint: {
    marginTop: 22,
    fontFamily: font.regular,
    fontSize: 15,
    lineHeight: 21,
    color: ob.sand,
  },
  knockWrap: { position: "absolute", left: 24, right: 24, bottom: 0 },
  knock: {
    height: 52,
    borderRadius: 26,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "rgba(245,235,220,0.08)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(245,235,220,0.5)",
  },
  knockText: { fontFamily: font.medium, fontSize: 15, color: ob.sand },
});
