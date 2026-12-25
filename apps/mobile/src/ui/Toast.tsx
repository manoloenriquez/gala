import { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, { FadeInDown, FadeOut, useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { radius, useTheme } from "@/theme";
import { Text } from "./Text";

type Listener = (msg: string) => void;
let listener: Listener | null = null;

/** Show a short, non-blocking status message (completion or error feedback). */
export function toast(message: string) {
  listener?.(message);
}

export function ToastHost() {
  const [msg, setMsg] = useState<{ text: string; id: number } | null>(null);
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const reduced = useReducedMotion();
  useEffect(() => {
    listener = (text) => setMsg({ text, id: Date.now() });
    return () => {
      listener = null;
    };
  }, []);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 2600);
    return () => clearTimeout(t);
  }, [msg]);
  if (!msg) return null;
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, bottom: insets.bottom + 72, alignItems: "center" }}>
      <Animated.View
        key={msg.id}
        entering={reduced ? undefined : FadeInDown.springify().damping(30)}
        exiting={FadeOut.duration(160)}
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
        style={{
          maxWidth: 340,
          paddingHorizontal: 16,
          paddingVertical: 11,
          borderRadius: radius.pill,
          backgroundColor: isDark ? colors.surfaceSunken : colors.label,
        }}
      >
        <Text variant="subhead" style={{ color: isDark ? colors.label : colors.background }}>
          {msg.text}
        </Text>
      </Animated.View>
    </View>
  );
}
