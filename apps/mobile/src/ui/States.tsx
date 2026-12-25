import { View } from "react-native";
import type { IconName } from "@gala/brand";
import { useTheme } from "@/theme";
import { Button } from "./Button";
import { Icon } from "./Icon";
import { Text } from "./Text";

export function EmptyState({
  icon = "discover",
  title,
  message,
  action,
}: {
  icon?: IconName;
  title: string;
  message?: string;
  action?: { title: string; onPress: () => void };
}) {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: "center", paddingHorizontal: 32, paddingVertical: 48, gap: 10 }}>
      <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.surfaceMuted, alignItems: "center", justifyContent: "center", marginBottom: 6 }}>
        <Icon name={icon} color={colors.labelSecondary} />
      </View>
      <Text variant="title3" center>
        {title}
      </Text>
      {message ? (
        <Text variant="callout" tone="secondary" center>
          {message}
        </Text>
      ) : null}
      {action ? <Button title={action.title} onPress={action.onPress} kind="secondary" compact style={{ marginTop: 8 }} /> : null}
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry: () => void }) {
  return (
    <EmptyState
      icon="refresh"
      title="Couldn't load this"
      message={message ?? "Check your connection and try again."}
      action={{ title: "Try again", onPress: onRetry }}
    />
  );
}
