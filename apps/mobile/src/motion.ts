/**
 * The app's motion, in one place: one strong ease-out curve for everything
 * that enters or moves (it starts at once and settles softly), short
 * durations, and the phone's reduce-motion setting, under which things only
 * fade and never travel.
 */
import { useEffect, useState } from "react";
import { AccessibilityInfo, Easing } from "react-native";

/** A strong ease-out: most of the motion happens in the first frames. */
export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

/** The phone's reduce-motion setting, kept current. */
export function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then((on) => live && setReduce(on));
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduce);
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  return reduce;
}
