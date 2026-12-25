import { View } from "react-native";
import { radius, useTheme } from "@/theme";
import { PressableScale } from "./Pressable";
import { Text } from "./Text";

export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: "row", backgroundColor: colors.surfaceMuted, borderRadius: radius.md, padding: 3 }} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <PressableScale
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={{ flex: 1, minHeight: 36, borderRadius: radius.sm, alignItems: "center", justifyContent: "center", backgroundColor: on ? colors.surface : "transparent" }}
          >
            <Text variant="subhead" weight={on ? "600" : "500"} tone={on ? "primary" : "secondary"} maxFontSizeMultiplier={1.3}>
              {o.label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}
