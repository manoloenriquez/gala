import { useEffect } from "react";
import { View, type DimensionValue } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { radius, useTheme } from "@/theme";

export function Skeleton({ height, width = "100%", r = radius.md }: { height: number; width?: DimensionValue; r?: number }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const o = useSharedValue(1);
  useEffect(() => {
    if (!reduced) o.value = withRepeat(withTiming(0.55, { duration: 900 }), -1, true);
  }, [o, reduced]);
  const style = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ height, width, borderRadius: r, backgroundColor: colors.surfaceMuted }, style]} />;
}

export function FeedSkeleton() {
  const heights = [[220, 160, 250], [170, 240, 190]];
  return (
    <View style={{ flexDirection: "row", gap: 10, paddingHorizontal: 12 }} accessibilityLabel="Loading" accessibilityRole="progressbar">
      {heights.map((col, i) => (
        <View key={i} style={{ flex: 1, gap: 18 }}>
          {col.map((h, j) => (
            <View key={j} style={{ gap: 8 }}>
              <Skeleton height={h} />
              <Skeleton height={12} width="80%" r={4} />
              <Skeleton height={10} width="45%" r={4} />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
