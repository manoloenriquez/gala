import { View } from "react-native";
import { router } from "expo-router";
import { paths, type PlaceSummary } from "@gala/core";
import { radius, useTheme } from "@/theme";
import { Icon } from "./Icon";
import { PressableScale } from "./Pressable";
import { SampleBadge } from "./SampleBadge";
import { Text } from "./Text";

export function PlaceRow({ place }: { place: Pick<PlaceSummary, "slug" | "name" | "neighborhood" | "category" | "isSample"> }) {
  const { colors } = useTheme();
  const meta = [place.category?.name, place.neighborhood?.name].filter(Boolean).join(" · ");
  return (
    <PressableScale
      onPress={() => router.push(paths.place(place.slug))}
      accessibilityRole="link"
      accessibilityLabel={`${place.name}${meta ? `, ${meta}` : ""}`}
      style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: radius.lg, backgroundColor: colors.surfaceMuted, minHeight: 64 }}
    >
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }}>
        <Icon name="pin" size={20} color={colors.accent} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Text variant="callout" weight="600" numberOfLines={1} style={{ flexShrink: 1 }}>
            {place.name}
          </Text>
          {place.isSample ? <SampleBadge /> : null}
        </View>
        {meta ? (
          <Text variant="footnote" tone="secondary" numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
      </View>
      <Icon name="chevronRight" size={18} color={colors.labelTertiary} />
    </PressableScale>
  );
}
