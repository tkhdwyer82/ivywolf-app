// apps/mobile/components/onboarding/DreamBackdrop.tsx
// The dream gate's background (D0–D2), Tim's cave films (26 Dec). First visit: the story film (dream-gate.mp4, the
// first 32 s of dream_figma_1 — "2037 - Ai was ruled by original thinkers…" typed out, ending on "18th January
// 2027 - Ivy was born…"), with its sound, then the 10 s loop that holds that last line (dream-loop.mp4), muted. Every
// other time (the door reopened, the closed door, sealed) it's the loop alone. The typewriter line is part of the
// films, so the app only types it itself when there's no film (DREAM_FILM null). Leaving the app and coming back
// carries on playing.

import { useCallback, useEffect, useState } from "react";
import { AppState, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "expo-router";
import {
  createVideoPlayer,
  VideoView,
  type VideoPlayer,
  type VideoSource,
} from "expo-video";
import { font, ob } from "./kit";

const DREAM_FILM: VideoSource | null = require("@/assets/onboarding/dream-gate.mp4");
const DREAM_LOOP: VideoSource | null = require("@/assets/onboarding/dream-loop.mp4");

export const GATE_LINE =
  "18th January 2027 - Ivy was born. It started with a key and a door. A dream and meaning is the key. On the other side of the door is a map to a future self...";

/** True once the cave film is in: the film carries the typewriter line, so the app doesn't draw its own. */
export const FILM_HAS_LINE = DREAM_FILM !== null;

/** Seconds into the story film where the last line ("18th January 2027…") starts; the form shows from here. */
export const STORY_LINE_AT = 20.5;

export function DreamBackdrop({
  dim = 0,
  story = false,
  onLastLine,
}: {
  dim?: number;
  story?: boolean;
  onLastLine?: () => void;
}) {
  const [player, setPlayer] = useState<VideoPlayer | null>(null);

  useFocusEffect(
    useCallback(() => {
      const first = story ? DREAM_FILM : DREAM_LOOP;
      if (!first) return;
      const p = createVideoPlayer(first);
      const toLoop = () => {
        p.loop = true;
        p.muted = true;
        p.play();
      };
      p.audioMixingMode = "mixWithOthers";
      if (story && DREAM_LOOP) {
        p.loop = false;
        p.muted = false;
      } else toLoop();
      const ended = p.addListener("playToEnd", () => {
        if (!story || !DREAM_LOOP || p.loop) return;
        tell();
        p.timeUpdateEventInterval = 0;
        p.replaceAsync(DREAM_LOOP).then(toLoop, toLoop);
      });
      let told = false;
      const tell = () => {
        if (told) return;
        told = true;
        onLastLine?.();
      };
      if (story && DREAM_LOOP) p.timeUpdateEventInterval = 0.5;
      const tick = p.addListener(
        "timeUpdate",
        ({ currentTime }) => currentTime >= STORY_LINE_AT && tell(),
      );
      const wake = AppState.addEventListener(
        "change",
        (state) => state === "active" && p.play(),
      );
      p.play();
      setPlayer(p);
      return () => {
        ended.remove();
        tick.remove();
        wake.remove();
        setPlayer(null);
        p.pause();
        p.release();
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps -- onLastLine is read once per focus
    }, [story]),
  );

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient
        colors={["#6B5440", "#B89878", "#E8D6BC"]}
        style={StyleSheet.absoluteFill}
      />
      {player ? (
        <VideoView
          player={player}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          nativeControls={false}
        />
      ) : null}
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: `rgba(20,14,8,${(FILM_HAS_LINE ? 0 : 0.18) + dim})`,
          },
        ]}
      />
    </View>
  );
}

/** The line types itself out once, a character at a time, with a block cursor. */
export function Typewriter({
  text = GATE_LINE,
  faded = false,
}: {
  text?: string;
  faded?: boolean;
}) {
  if (FILM_HAS_LINE) return null;
  return <TypedLine text={text} faded={faded} />;
}

function TypedLine({ text, faded }: { text: string; faded: boolean }) {
  const [n, setN] = useState(faded ? text.length : 0);
  useEffect(() => {
    if (n >= text.length) return;
    const t = setTimeout(() => setN((x) => x + 1), 32);
    return () => clearTimeout(t);
  }, [n, text]);
  return (
    <Text
      style={[tw.line, faded && { opacity: 0.45 }]}
      accessibilityLabel={text}
    >
      {text.slice(0, n)}
      <Text style={tw.cursor}>█</Text>
    </Text>
  );
}

const tw = StyleSheet.create({
  line: {
    fontFamily: font.monoBold,
    fontSize: 16,
    lineHeight: 23,
    color: ob.sand,
    textShadowColor: "rgba(0,0,0,0.35)",
    textShadowRadius: 6,
  },
  cursor: { color: ob.sand, opacity: 0.85 },
});
