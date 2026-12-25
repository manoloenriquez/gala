import type { ReactNode } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/theme";
import { IconButton } from "./Button";

/** Back button and actions floating over full-bleed media, on a translucent chrome disc. */
export function FloatingHeader({ right }: { right?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  return (
    <View
      pointerEvents="box-none"
      style={{ position: "absolute", top: insets.top + 4, left: 12, right: 12, flexDirection: "row", justifyContent: "space-between", zIndex: 10 }}
    >
      <IconButton
        name="chevronLeft"
        label="Back"
        filled
        tint={colors.chrome}
        onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
      />
      <View style={{ flexDirection: "row", gap: 8 }}>{right}</View>
    </View>
  );
}
