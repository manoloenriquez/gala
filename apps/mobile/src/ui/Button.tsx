import { ActivityIndicator, View, type StyleProp, type ViewStyle } from "react-native";
import type { IconName } from "@gala/brand";
import { radius, useTheme } from "@/theme";
import { Icon } from "./Icon";
import { PressableScale } from "./Pressable";
import { Text } from "./Text";

type Kind = "primary" | "secondary" | "plain" | "destructive";

export function Button({
  title,
  onPress,
  kind = "primary",
  icon,
  loading,
  disabled,
  style,
  accessibilityHint,
  compact,
}: {
  title: string;
  onPress: () => void;
  kind?: Kind;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
  compact?: boolean;
}) {
  const { colors } = useTheme();
  const bg = { primary: colors.accent, secondary: colors.surfaceMuted, plain: "transparent", destructive: colors.surfaceMuted }[kind];
  const fg = { primary: colors.onAccent, secondary: colors.label, plain: colors.accent, destructive: colors.danger }[kind];
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      style={[
        {
          minHeight: compact ? 36 : 48,
          paddingHorizontal: compact ? 14 : 20,
          borderRadius: compact ? radius.pill : radius.md,
          backgroundColor: bg,
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "row",
          gap: 8,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {icon ? <Icon name={icon} size={compact ? 18 : 20} color={fg} /> : null}
          <Text variant={compact ? "subhead" : "callout"} weight="600" style={{ color: fg }} maxFontSizeMultiplier={1.4}>
            {title}
          </Text>
        </View>
      )}
    </PressableScale>
  );
}

/** Round icon-only control with a 44pt hit target. */
export function IconButton({
  name,
  label,
  onPress,
  color,
  filled,
  size = 22,
  tint,
}: {
  name: IconName;
  label: string;
  onPress: () => void;
  color?: string;
  filled?: boolean;
  size?: number;
  tint?: string;
}) {
  const { colors } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={{
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: filled ? (tint ?? colors.chrome) : "transparent",
      }}
    >
      <Icon name={name} size={size} color={color ?? colors.label} />
    </PressableScale>
  );
}
