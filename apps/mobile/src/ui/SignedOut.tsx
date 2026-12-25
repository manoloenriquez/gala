import { View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { IconName } from "@gala/brand";
import { useTheme } from "@/theme";
import { Button } from "./Button";
import { Icon } from "./Icon";
import { Text } from "./Text";

export function SignedOut({ icon, title, message, reason }: { icon: IconName; title: string; message: string; reason: string }) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + 80, paddingHorizontal: 32, alignItems: "center", gap: 14 }}>
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.accentSoft, alignItems: "center", justifyContent: "center" }}>
        <Icon name={icon} size={28} color={colors.accent} />
      </View>
      <Text variant="title1" center accessibilityRole="header">
        {title}
      </Text>
      <Text variant="callout" tone="secondary" center>
        {message}
      </Text>
      <Button title="Sign in or create account" onPress={() => router.push({ pathname: "/auth", params: { reason } })} style={{ alignSelf: "stretch", marginTop: 10 }} />
      <Text variant="footnote" tone="tertiary" center>
        Browsing is always open — an account is only for saving and posting.
      </Text>
    </View>
  );
}
