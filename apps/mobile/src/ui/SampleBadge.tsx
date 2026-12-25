import { View } from "react-native";
import { radius, useTheme } from "@/theme";
import { Text } from "./Text";

/** Demo content is always labelled. */
export function SampleBadge({ overlay }: { overlay?: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityLabel="Sample content"
      style={{
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: radius.pill,
        backgroundColor: overlay ? "rgba(14,13,12,0.55)" : colors.surfaceMuted,
        alignSelf: "flex-start",
      }}
    >
      <Text variant="caption" style={{ color: overlay ? "#fff" : colors.labelSecondary, fontSize: 11 }} maxFontSizeMultiplier={1.2}>
        Sample
      </Text>
    </View>
  );
}
