import type { ComponentProps } from "react";
import { TextInput, View } from "react-native";
import { radius, useTheme } from "@/theme";
import { Text } from "./Text";

export function TextField({
  label,
  error,
  hint,
  style,
  multiline,
  ...rest
}: ComponentProps<typeof TextInput> & { label: string; error?: string; hint?: string }) {
  {
    const { colors } = useTheme();
    return (
      <View style={{ gap: 6 }}>
        <Text variant="subhead" tone="secondary">
          {label}
        </Text>
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          placeholderTextColor={colors.labelTertiary}
          multiline={multiline}
          {...rest}
          style={[
            {
              minHeight: multiline ? 112 : 48,
              borderRadius: radius.md,
              paddingHorizontal: 14,
              paddingTop: multiline ? 12 : 0,
              paddingBottom: multiline ? 12 : 0,
              backgroundColor: colors.surfaceMuted,
              color: colors.label,
              fontSize: 16,
              textAlignVertical: multiline ? "top" : "center",
              borderWidth: error ? 1 : 0,
              borderColor: colors.danger,
            },
            style,
          ]}
        />
        {error ? (
          <Text variant="footnote" tone="danger" accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : hint ? (
          <Text variant="footnote" tone="tertiary">
            {hint}
          </Text>
        ) : null}
      </View>
    );
  }
}
