import { useState } from "react";
import { ScrollView, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { pluralize } from "@gala/core";
import { useAuth } from "@/auth/AuthProvider";
import { api } from "@/lib/supabase";
import { radius, useTheme } from "@/theme";
import { Icon } from "@/ui/Icon";
import { PressableScale } from "@/ui/Pressable";
import { Text } from "@/ui/Text";
import { toast } from "@/ui/Toast";

export default function SaveTo() {
  const { postId } = useLocalSearchParams<{ postId: string }>();
  const { colors } = useTheme();
  const { userId } = useAuth();
  const qc = useQueryClient();
  const collections = useQuery({ queryKey: ["collections", userId], queryFn: () => api.collectionsFor(userId!), enabled: !!userId });
  const ids = useQuery({ queryKey: ["collection-ids", postId, userId], queryFn: () => api.collectionIdsContaining(postId), enabled: !!userId });
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});

  async function toggle(collectionId: string, title: string) {
    const current = overrides[collectionId] ?? ids.data?.includes(collectionId) ?? false;
    setOverrides((o) => ({ ...o, [collectionId]: !current }));
    void Haptics.selectionAsync();
    try {
      await api.setInCollection(collectionId, postId, !current);
      toast(!current ? `Added to “${title}”` : `Removed from “${title}”`);
      void qc.invalidateQueries({ queryKey: ["collections"] });
      void qc.invalidateQueries({ queryKey: ["collection"] });
    } catch (e) {
      setOverrides((o) => ({ ...o, [collectionId]: current }));
      toast((e as Error).message);
    }
  }

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ padding: 16, gap: 6 }}>
      <PressableScale
        onPress={() => {
          router.back();
          router.push({ pathname: "/collection-form", params: { postId } });
        }}
        accessibilityRole="button"
        accessibilityLabel="New collection"
        style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingHorizontal: 8 }}
      >
        <View style={{ width: 44, height: 44, borderRadius: radius.sm, backgroundColor: colors.surfaceMuted, alignItems: "center", justifyContent: "center" }}>
          <Icon name="plus" size={22} color={colors.accent} />
        </View>
        <Text variant="callout" weight="600" tone="accent">
          New collection
        </Text>
      </PressableScale>
      {(collections.data ?? []).map((c) => {
        const on = overrides[c.id] ?? ids.data?.includes(c.id) ?? false;
        return (
          <PressableScale
            key={c.id}
            onPress={() => toggle(c.id, c.title)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            accessibilityLabel={c.title}
            style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingHorizontal: 8 }}
          >
            <Image source={c.covers[0] ? { uri: c.covers[0].url } : null} style={{ width: 44, height: 44, borderRadius: radius.sm, backgroundColor: c.covers[0]?.color ?? colors.surfaceMuted }} contentFit="cover" />
            <View style={{ flex: 1 }}>
              <Text variant="callout" weight="500">
                {c.title}
              </Text>
              <Text variant="footnote" tone="tertiary">
                {c.isPublic ? "Public" : "Private"} · {pluralize(c.itemCount, "post")}
              </Text>
            </View>
            <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: on ? colors.accent : "transparent", borderWidth: on ? 0 : 1.5, borderColor: colors.separatorStrong }}>
              {on ? <Icon name="check" size={16} color={colors.onAccent} strokeWidth={2.5} /> : null}
            </View>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}
