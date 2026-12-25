import { View } from "react-native";
import { router, Stack } from "expo-router";
import { useTheme } from "@/theme";
import { EmptyState } from "@/ui/States";

export default function NotFound() {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, justifyContent: "center", backgroundColor: colors.background }}>
      <Stack.Screen options={{ title: "" }} />
      <EmptyState icon="discover" title="We couldn't find that" message="The link may be old or the content was removed." action={{ title: "Go to Discover", onPress: () => router.replace("/") }} />
    </View>
  );
}
