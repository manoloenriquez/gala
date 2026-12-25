import { View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { paths, pluralize, type CollectionSummary } from "@gala/core";
import { radius, useTheme } from "@/theme";
import { Icon } from "./Icon";
import { PressableScale } from "./Pressable";
import { Text } from "./Text";

/** 2×2 mosaic cover — the collection is described by what's inside it. */
function Cover({ c, size }: { c: CollectionSummary; size: number }) {
  const { colors } = useTheme();
  const cells = [0, 1, 2, 3];
  const half = (size - 2) / 2;
  if (c.covers.length < 4) {
    const one = c.covers[0];
    return (
      <View style={{ width: size, height: size, borderRadius: radius.lg, overflow: "hidden", backgroundColor: colors.surfaceMuted, alignItems: "center", justifyContent: "center" }}>
        {one ? <Image source={{ uri: one.url }} style={{ width: size, height: size }} contentFit="cover" /> : <Icon name="collections" color={colors.labelTertiary} size={28} />}
      </View>
    );
  }
  return (
    <View style={{ width: size, height: size, borderRadius: radius.lg, overflow: "hidden", flexDirection: "row", flexWrap: "wrap", gap: 2 }}>
      {cells.map((i) => (
        <Image key={i} source={{ uri: c.covers[i]!.url }} style={{ width: half, height: half, backgroundColor: c.covers[i]!.color ?? colors.surfaceMuted }} contentFit="cover" />
      ))}
    </View>
  );
}

export function CollectionGrid({ items, onCreate }: { items: CollectionSummary[]; onCreate?: () => void }) {
  const { width } = useWindowDimensions();
  const { colors } = useTheme();
  const size = (width - 20 * 2 - 14) / 2;
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14, paddingHorizontal: 20 }}>
      {onCreate ? (
        <PressableScale onPress={onCreate} accessibilityRole="button" accessibilityLabel="New collection" style={{ width: size, gap: 8 }}>
          <View style={{ width: size, height: size, borderRadius: radius.lg, backgroundColor: colors.surfaceMuted, alignItems: "center", justifyContent: "center" }}>
            <Icon name="plus" size={28} color={colors.labelSecondary} />
          </View>
          <Text variant="subhead" weight="600">
            New collection
          </Text>
        </PressableScale>
      ) : null}
      {items.map((c) => (
        <PressableScale
          key={c.id}
          onPress={() => router.push(paths.collection(c.id))}
          accessibilityRole="link"
          accessibilityLabel={`${c.title}, ${pluralize(c.itemCount, "post")}, ${c.isPublic ? "public" : "private"}`}
          style={{ width: size, gap: 8 }}
        >
          <Cover c={c} size={size} />
          <View>
            <Text variant="subhead" weight="600" numberOfLines={1}>
              {c.title}
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              {!c.isPublic ? <Icon name="lock" size={12} color={colors.labelTertiary} /> : null}
              <Text variant="footnote" tone="tertiary">
                {pluralize(c.itemCount, "post")}
              </Text>
            </View>
          </View>
        </PressableScale>
      ))}
    </View>
  );
}
