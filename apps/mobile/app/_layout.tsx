// apps/mobile/app/_layout.tsx
// Clerk wraps everything; signed-out users only ever see /sign-in. Signed in: Home (/) and the screens it opens —
// no tab bar; the nav trio (components/Nav.tsx) is the navigation: Home · ⊕ · Mini. Search opens from Home's header.
// First run (lib/onboarding): the intro film (/intro) shows once before anything else; after sign-in, setup
// (/onboarding/use → permissions → dream → sealed) shows once before Home. The guards pick the first screen she may
// see, so the order of the groups below matters.
// Every later open (cold, or back after 30+ min away) plays the opening over everything first (components/Opening.tsx).

import { ClerkProvider, useAuth } from "@clerk/clerk-expo";
import { tokenCache } from "@clerk/clerk-expo/token-cache";
import { router, Stack } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { color, hero } from "@/lib/theme";
import { loadOnboarding, useOnboarding } from "@/lib/onboarding";
import { useFonts } from "expo-font";
import { FONT_FILES } from "@/components/onboarding/kit";
import { Opening } from "@/components/Opening";
import { awayLongEnough } from "@/lib/openings";

const PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY!;

function Routes() {
  const { isLoaded, isSignedIn } = useAuth();
  const onboarding = useOnboarding();
  // Space Grotesk / Space Mono for the first-run screens; if they fail to load, the system font stands in.
  const [fontsLoaded, fontError] = useFonts(FONT_FILES);
  useEffect(() => {
    loadOnboarding();
  }, []);
  useReminderTaps(isLoaded && !!isSignedIn);
  const opening = useOpening(
    isLoaded &&
      onboarding.loaded &&
      !!isSignedIn &&
      onboarding.state.introSeen &&
      onboarding.state.completed,
  );
  if (!isLoaded || !onboarding.loaded || (!fontsLoaded && !fontError))
    return null;
  const { introSeen, completed } = onboarding.state;

  return (
    <>
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: color.paper },
          headerShadowVisible: false,
        }}
      >
        {/* P0: the intro film, once, before sign-in (or before setup for someone already signed in). */}
        <Stack.Protected guard={!introSeen}>
          <Stack.Screen
            name="intro"
            options={{
              headerShown: false,
              animation: "fade",
              contentStyle: { backgroundColor: "#000" },
            }}
          />
        </Stack.Protected>
        <Stack.Protected guard={!!isSignedIn && introSeen && completed}>
          <Stack.Screen
            name="index"
            options={{
              headerShown: false,
              contentStyle: { backgroundColor: hero.room },
            }}
          />
          <Stack.Screen
            name="idea/[id]"
            options={{
              headerShown: false,
              contentStyle: { backgroundColor: hero.room },
            }}
          />
          <Stack.Screen
            name="idea/transcript/[id]"
            options={{
              headerShown: false,
              presentation: "modal",
              contentStyle: { backgroundColor: "#FAFAF7" },
            }}
          />
          {/* Save to (I2): always a sheet sliding up over the idea page, never a push — full height, to the top safe area. */}
          <Stack.Screen
            name="idea/save/[id]"
            options={{
              headerShown: false,
              presentation: "formSheet",
              sheetAllowedDetents: [1],
              sheetGrabberVisible: true,
              sheetCornerRadius: 28,
              contentStyle: { backgroundColor: hero.room },
            }}
          />
          {/* View idea (B.8a I3): a bottom sheet over the idea page, like Pinterest's comments — 85 %, drag down to close. */}
          <Stack.Screen
            name="idea/view/[id]"
            options={{
              headerShown: false,
              presentation: "formSheet",
              sheetAllowedDetents: [0.85],
              sheetGrabberVisible: true,
              sheetCornerRadius: 28,
              contentStyle: { backgroundColor: hero.room },
            }}
          />
          <Stack.Screen
            name="idea/edit/[id]"
            options={{
              headerShown: false,
              presentation: "modal",
              contentStyle: { backgroundColor: hero.room },
            }}
          />
          <Stack.Screen
            name="mini"
            options={{
              headerShown: false,
              animation: "none",
              contentStyle: { backgroundColor: "#000" },
            }}
          />
          <Stack.Screen
            name="search"
            options={{
              headerShown: false,
              animation: "fade",
              contentStyle: { backgroundColor: hero.room },
            }}
          />
          {/* The Ivy library (inspiration demo): hidden, from a long-press on Home's IVY wordmark. */}
          <Stack.Screen
            name="inspiration/index"
            options={{
              headerShown: false,
              animation: "fade",
              contentStyle: { backgroundColor: hero.room },
            }}
          />
          <Stack.Screen
            name="inspiration/[id]"
            options={{
              headerShown: false,
              contentStyle: { backgroundColor: hero.room },
            }}
          />
          <Stack.Screen
            name="explore"
            options={{
              headerShown: false,
              animation: "none",
              contentStyle: { backgroundColor: hero.room },
            }}
          />
          <Stack.Screen
            name="notes"
            options={{
              title: "Voice notes",
              headerBackTitle: "Home",
              headerStyle: { backgroundColor: color.paper },
            }}
          />
          <Stack.Screen
            name="map/index"
            options={{
              headerShown: false,
              contentStyle: { backgroundColor: "#F1F0EC" },
            }}
          />
          <Stack.Screen
            name="map/new"
            options={{
              headerShown: false,
              contentStyle: { backgroundColor: "#F1F0EC" },
            }}
          />
          <Stack.Screen
            name="map/island/[i]"
            options={{
              headerShown: false,
              contentStyle: { backgroundColor: "#F1F0EC" },
            }}
          />
          <Stack.Screen
            name="map/step/[i]/[s]"
            options={{
              headerShown: false,
              contentStyle: { backgroundColor: "#F1F0EC" },
            }}
          />
          <Stack.Screen
            name="profile"
            options={{
              headerShown: false,
              contentStyle: { backgroundColor: "#F1F0EC" },
            }}
          />
          <Stack.Screen
            name="trash"
            options={{
              title: "Trash",
              headerBackTitle: "Voice notes",
              headerStyle: { backgroundColor: color.paper },
            }}
          />
          <Stack.Screen
            name="record"
            options={{ headerShown: false, presentation: "fullScreenModal" }}
          />
          <Stack.Screen
            name="add"
            options={{
              headerShown: false,
              presentation: "transparentModal",
              animation: "fade",
              contentStyle: { backgroundColor: "transparent" },
            }}
          />
          <Stack.Screen
            name="connections"
            options={{
              title: "Connect",
              headerBackTitle: "Home",
              contentStyle: { backgroundColor: hero.room },
            }}
          />
          <Stack.Screen
            name="muse"
            options={{
              title: "Connect your Muse",
              headerBackTitle: "Connect",
              contentStyle: { backgroundColor: hero.room },
            }}
          />
          <Stack.Screen
            name="things"
            options={{
              headerShown: false,
              contentStyle: { backgroundColor: hero.room },
            }}
          />
          <Stack.Screen
            name="todo/[id]"
            options={{
              headerShown: false,
              contentStyle: { backgroundColor: hero.room },
            }}
          />
          <Stack.Screen
            name="project/[id]"
            options={{
              headerShown: false,
              contentStyle: { backgroundColor: hero.room },
            }}
          />
          <Stack.Screen
            name="suggestion/[id]"
            options={{
              headerShown: false,
              contentStyle: { backgroundColor: hero.room },
            }}
          />
          <Stack.Screen
            name="recipe/[id]"
            options={{
              headerShown: false,
              contentStyle: { backgroundColor: hero.room },
            }}
          />
          <Stack.Screen
            name="author/[id]"
            options={{
              headerShown: false,
              contentStyle: { backgroundColor: hero.room },
            }}
          />
        </Stack.Protected>
        {/* P2 → P3 → D0/D1 → D2: setup, once, after sign-in. */}
        <Stack.Protected guard={!!isSignedIn && introSeen && !completed}>
          <Stack.Screen
            name="onboarding/use"
            options={{
              headerShown: false,
              animation: "fade",
              contentStyle: { backgroundColor: "#F4F2ED" },
            }}
          />
          <Stack.Screen
            name="onboarding/permissions"
            options={{
              headerShown: false,
              contentStyle: { backgroundColor: "#F4F2ED" },
            }}
          />
          <Stack.Screen
            name="onboarding/dream"
            options={{
              headerShown: false,
              animation: "fade",
              contentStyle: { backgroundColor: "#2A2016" },
            }}
          />
          <Stack.Screen
            name="onboarding/sealed"
            options={{
              headerShown: false,
              animation: "fade",
              gestureEnabled: false,
              contentStyle: { backgroundColor: "#2A2016" },
            }}
          />
        </Stack.Protected>
        <Stack.Protected guard={!isSignedIn && introSeen}>
          <Stack.Screen name="sign-in" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={!isSignedIn}>
          {/* Dev builds only (app/dev-sign-in.tsx): the simulator's ticket sign-in. */}
          <Stack.Screen name="dev-sign-in" options={{ headerShown: false }} />
        </Stack.Protected>
        {/* Apple / Google sign-in hand-back (app/sso-callback.tsx). */}
        <Stack.Screen
          name="sso-callback"
          options={{ headerShown: false, animation: "none" }}
        />
        {/* Testing: ivywolf://reset-onboarding clears the first-run state. */}
        <Stack.Screen
          name="reset-onboarding"
          options={{ headerShown: false, animation: "none" }}
        />
      </Stack>
      {opening.show ? <Opening onDone={opening.done} /> : null}
    </>
  );
}

/**
 * The opening (lib/openings.ts): once when the app starts for someone past first run, and again when she comes back
 * after being away 30+ minutes. Finishing setup in this session doesn't trigger it — she's just seen the gate.
 */
function useOpening(eligible: boolean) {
  const [show, setShow] = useState(false);
  const decided = useRef(false);
  const leftAt = useRef<number | null>(null);
  useEffect(() => {
    if (decided.current || !eligible) return;
    decided.current = true;
    setShow(true);
  }, [eligible]);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "background") leftAt.current = Date.now();
      else if (state === "active") {
        if (eligible && awayLongEnough(leftAt.current, Date.now()))
          setShow(true);
        leftAt.current = null;
      }
    });
    return () => sub.remove();
  }, [eligible]);
  return { show, done: () => setShow(false) };
}

/**
 * Remind me (P18): show a reminder even with the app open, and a tap on one opens its to-do. Loaded on use, so a
 * build made before expo-notifications was added still starts.
 */
function useReminderTaps(ready: boolean) {
  useEffect(() => {
    if (!ready) return;
    let sub: { remove: () => void } | undefined;
    let gone = false;
    import("expo-notifications")
      .then((N) => {
        if (gone) return;
        N.setNotificationHandler({
          handleNotification: async () => ({
            shouldShowBanner: true,
            shouldShowList: true,
            shouldPlaySound: true,
            shouldSetBadge: false,
          }),
        });
        const open = (
          r: {
            notification: {
              request: { content: { data?: Record<string, unknown> } };
            };
          } | null,
        ) => {
          const id = r?.notification.request.content.data?.todoId;
          if (typeof id === "string") router.push(`/todo/${id}`);
        };
        N.getLastNotificationResponseAsync()
          .then(open)
          .catch(() => {});
        sub = N.addNotificationResponseReceivedListener(open);
      })
      .catch(() => {});
    return () => {
      gone = true;
      sub?.remove();
    };
  }, [ready]);
}

export default function RootLayout() {
  return (
    // Gesture Handler's root: the hold arc (components/HoldArc.tsx) is a Pan that activates after a long press.
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ClerkProvider publishableKey={PUBLISHABLE_KEY} tokenCache={tokenCache}>
        <StatusBar style="dark" />
        <Routes />
      </ClerkProvider>
    </GestureHandlerRootView>
  );
}
