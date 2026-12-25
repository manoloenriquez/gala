import { radius, useTheme } from "@/theme";
import { PressableScale } from "./Pressable";
import { Text } from "./Text";

export function Chip({ label, selected, onPress, accessibilityLabel }: { label: string; selected?: boolean; onPress: () => void; accessibilityLabel?: string }) {
  const { colors } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: !!selected }}
      style={{
        minHeight: 36,
        paddingHorizontal: 14,
        borderRadius: radius.pill,
        justifyContent: "center",
        backgroundColor: selected ? colors.label : colors.surfaceMuted,
      }}
    >
      <Text variant="subhead" maxFontSizeMultiplier={1.3} style={{ color: selected ? colors.background : colors.label }}>
        {label}
      </Text>
    </PressableScale>
  );
}
