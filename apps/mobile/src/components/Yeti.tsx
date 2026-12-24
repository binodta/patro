/**
 * 400bc's mascot, the app's side of brand/mascot/Yeti.astro: his eyes follow a
 * finger on the screen (the parent passes it to look()), he blinks, and a tap
 * makes him hop into the next pose with something to say. With the phone's
 * animations turned off he neither hops nor blinks.
 */
import type { Locale } from "@patro/core";
import { useEffect, useImperativeHandle, useRef, useState, type ComponentRef, type Ref } from "react";
import { AccessibilityInfo, Animated, Easing, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { POSES, PUPIL, REACH, STAGE } from "../../../../brand/mascot/poses";
import { usePalette } from "../theme";

export interface YetiHandle {
  /** Turns his eyes to a point on the screen. */
  look: (pageX: number, pageY: number) => void;
}

const poses = [
  { ...POSES.wave, image: require("../../../../brand/mascot/web/wave.webp"), ne: "नमस्ते!", en: "Namaste!" },
  { ...POSES.point, image: require("../../../../brand/mascot/web/point.webp"), ne: "400bc.com पनि हेर्नुहोस्!", en: "Have a look at 400bc.com too!" },
  { ...POSES.confused, image: require("../../../../brand/mascot/web/confused.webp"), ne: "आज कति गते हो?", en: "What's the date today?" },
  { ...POSES.celebrate, image: require("../../../../brand/mascot/web/celebrate.webp"), ne: "पात्रोमा विज्ञापन छैन!", en: "Patro has no ads!" },
];

const WIDTH = 176;
const k = WIDTH / STAGE.w;
const HEIGHT = STAGE.h * k;

export function Yeti({ lang, ref }: { lang: Locale; ref?: Ref<YetiHandle> }) {
  const p = usePalette();
  const [now, setNow] = useState(0);
  const [still, setStill] = useState(true);
  const stage = useRef<ComponentRef<typeof View>>(null);
  const gaze = useRef(new Animated.ValueXY({ x: 8 * k, y: 10 * k })).current;
  const lids = useRef(new Animated.Value(1)).current;
  const hop = useRef(new Animated.Value(0)).current;
  const pose = poses[now];

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setStill);
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setStill);
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (still) return;
    const lid = (toValue: number) => Animated.timing(lids, { toValue, duration: 90, useNativeDriver: true });
    const blink = Animated.loop(Animated.sequence([Animated.delay(4500), lid(0.06), lid(1)]));
    blink.start();
    return () => {
      blink.stop();
      lids.setValue(1);
    };
  }, [still]);

  useImperativeHandle(ref, () => ({
    look: (pageX, pageY) =>
      stage.current?.measureInWindow((left, top) => {
        // His eyes are about 30% down the picture, just left of the middle.
        const x = pageX - (left + WIDTH * 0.48);
        const y = pageY - (top + HEIGHT * 0.3);
        const far = Math.hypot(x, y) || 1;
        const reach = REACH * k * Math.min(1, far / (WIDTH / 3));
        Animated.timing(gaze, {
          toValue: { x: (x / far) * reach, y: (y / far) * reach },
          duration: still ? 0 : 120,
          useNativeDriver: true,
        }).start();
      }),
  }));

  const next = () => {
    setNow((now + 1) % poses.length);
    if (still) return;
    hop.setValue(0);
    Animated.timing(hop, { toValue: 1, duration: 450, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  };

  return (
    <View style={styles.yeti}>
      <View style={[styles.says, { borderColor: p.ink }]} accessibilityLiveRegion="polite">
        <Text style={[styles.saysText, { color: p.ink }]}>{pose[lang]}</Text>
      </View>
      <Pressable
        onPress={next}
        accessibilityRole="button"
        accessibilityLabel={lang === "en" ? "Yeti: tap to talk" : "यती: बोलाउन थिच्नुहोस्"}
      >
        <Animated.View
          style={{
            width: WIDTH,
            height: HEIGHT,
            transform: [{ translateY: hop.interpolate({ inputRange: [0, 0.45, 1], outputRange: [0, -20, 0] }) }],
          }}
        >
          <View ref={stage} collapsable={false} style={StyleSheet.absoluteFill}>
            <View style={{ position: "absolute", left: pose.x * k, bottom: 5 * k, width: pose.w * k, height: pose.h * k }}>
              {/* fadeDuration: Android would fade each pose in over the last. */}
              <Image source={pose.image} style={{ width: pose.w * k, height: pose.h * k }} fadeDuration={0} />
              {pose.eyes.map(([cx, cy, rx, ry]) => (
                <Animated.View
                  key={cx}
                  style={[
                    styles.eye,
                    { left: (cx - rx) * k, top: (cy - ry) * k, width: 2 * rx * k, height: 2 * ry * k, borderRadius: rx * k, borderWidth: 8 * k },
                    { transform: [{ scaleY: lids }] },
                  ]}
                >
                  <Animated.View style={[styles.pupil, { transform: gaze.getTranslateTransform() }]}>
                    <View style={styles.shine} />
                  </Animated.View>
                </Animated.View>
              ))}
            </View>
          </View>
        </Animated.View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  yeti: { alignItems: "center", marginTop: 8, marginBottom: 20 },
  says: { borderWidth: 2, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 6, marginBottom: 12 },
  saysText: { fontSize: 16, lineHeight: 24, textAlign: "center" },
  eye: { position: "absolute", backgroundColor: "#fff", borderColor: "#0f1430", alignItems: "center", justifyContent: "center" },
  pupil: { width: 2 * PUPIL * k, height: 2 * PUPIL * k, borderRadius: PUPIL * k, backgroundColor: "#0f1430" },
  shine: { position: "absolute", left: 37 * k, top: 13 * k, width: 20 * k, height: 20 * k, borderRadius: 10 * k, backgroundColor: "#fff" },
});
