/**
 * The hero, shuttling between days: when the selected day changes, the old
 * day slides a little toward one side and fades while the new one comes in
 * from the other. A later day comes from the right, an earlier one from the
 * left, so the motion follows time. It is short and small on purpose: the
 * reader asked for a day, and the day should simply be there.
 *
 * Only transform and opacity move, on the native driver. Each change gets
 * its own Animated.Value that starts at 0, so the first frame is already the
 * start of the motion; a tap mid-way stops the running one and starts afresh
 * from the day then shown. With reduce-motion on, it is a plain crossfade.
 */
import type { DayView, Locale } from "@patro/core";
import { useEffect, useState } from "react";
import { Animated, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { EASE_OUT, useReduceMotion } from "../motion";
import { DayHero } from "./DayHero";

interface Props {
  view: DayView;
  lang: Locale;
}

/** How far each layer travels, in points. */
const OFFSET = 20;
const DURATION = 220;
const FADE_DURATION = 160;

interface Leaving {
  view: DayView;
  lang: Locale;
  /** +1 when the new day is later, -1 when earlier. */
  dir: 1 | -1;
  progress: Animated.Value;
}

export function HeroShuttle({ view, lang }: Props) {
  const reduce = useReduceMotion();
  const [state, setState] = useState<{ view: DayView; lang: Locale; leaving: Leaving | null }>({
    view,
    lang,
    leaving: null,
  });

  // A new day: remember the one leaving, during render, so the very first
  // frame of the new day is already drawn at the start of the motion.
  if (view.ad !== state.view.ad) {
    setState({
      view,
      lang,
      leaving: { view: state.view, lang: state.lang, dir: view.ad > state.view.ad ? 1 : -1, progress: new Animated.Value(0) },
    });
  } else if (lang !== state.lang) {
    setState({ view, lang, leaving: null });
  }

  // The hero keeps the height of the tallest day it has shown and never
  // shrinks: a day with a long festival line would otherwise push the month
  // below down, and the next shorter day pull it back up, so the grid jumped
  // under the reader's finger at each tap. It grows at most once per length.
  const [minHeight, setMinHeight] = useState(0);
  const measure = (e: LayoutChangeEvent) => {
    const height = Math.ceil(e.nativeEvent.layout.height);
    setMinHeight((h) => (height > h ? height : h));
  };

  const { leaving } = state;
  useEffect(() => {
    if (!leaving) return;
    const run = Animated.timing(leaving.progress, {
      toValue: 1,
      duration: reduce ? FADE_DURATION : DURATION,
      easing: EASE_OUT,
      useNativeDriver: true,
    });
    run.start(({ finished }) => {
      if (finished) setState((s) => (s.leaving === leaving ? { ...s, leaving: null } : s));
    });
    return () => run.stop();
  }, [leaving]);

  // The incoming layer keeps its place in the tree whether or not a day is
  // leaving, so the hero is not remounted when the motion ends.
  let outStyle;
  let inStyle;
  if (leaving) {
    const { progress, dir } = leaving;
    const offset = reduce ? 0 : OFFSET;
    // On the eased progress: the old day is gone by about half the time, and
    // the new one starts to show only once the old has mostly faded, so the
    // two numerals barely overlap.
    outStyle = {
      opacity: progress.interpolate({ inputRange: [0, 0.85], outputRange: [1, 0], extrapolate: "clamp" }),
      transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, -dir * offset] }) }],
    };
    inStyle = {
      opacity: progress.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 0, 1], extrapolate: "clamp" }),
      transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [dir * offset, 0] }) }],
    };
  }

  return (
    <View style={{ minHeight }}>
      {leaving ? (
        <Animated.View
          style={[styles.leaving, outStyle]}
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        >
          <DayHero view={leaving.view} lang={leaving.lang} />
        </Animated.View>
      ) : null}
      <Animated.View style={inStyle} onLayout={measure}>
        <DayHero view={view} lang={lang} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  leaving: { position: "absolute", top: 0, left: 0, right: 0 },
});
