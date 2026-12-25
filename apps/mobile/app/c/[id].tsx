import { Alert, View } from "react-native";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { paths, pluralize } from "@gala/core";
import { useAuth } from "@/auth/AuthProvider";
import { api } from "@/lib/supabase";
import { track } from "@/lib/analytics";
import { shareLink } from "@/lib/share";
import { useTheme } from "@/theme";
import { Avatar } from "@/ui/Avatar";
import { Button, IconButton } from "@/ui/Button";
import { Icon } from "@/ui/Icon";
import { MasonryFeed } from "@/ui/MasonryFeed";
import { PressableScale } from "@/ui/Pressable";
import { EmptyState, ErrorState } from "@/ui/States";
import { Text } from "@/ui/Text";
import { toast } from "@/ui/Toast";

export default function CollectionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { userId } = useAuth();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["collection", id, userId], queryFn: () => api.collection(id) });
  const c = q.data;
  const isOwner = !!c && c.ownerId === userId;

  async function share() {
    if (!c) return;
    if (!c.isPublic) {
      Alert.alert("Make this collection public?", "Anyone with the link will be able to see it.", [
        { text: "Cancel", style: "cancel" },
        {
          text: "Make public & share",
          onPress: async () => {
            try {
              await api.updateCollection(c.id, { title: c.title, description: c.description, isPublic: true });
              void qc.invalidateQueries({ queryKey: ["collection", id] });
              if (await shareLink(paths.collection(c.id), c.title)) track("collection_shared", { collection_id: c.id });
            } catch (e) {
              toast((e as Error).message);
            }
          },
        },
      ]);
      return;
    }
    if (await shareLink(paths.collection(c.id), c.title)) track("collection_shared", { collection_id: c.id });
  }

  function remove() {
    if (!c) return;
    Alert.alert(`Delete “${c.title}”?`, "The posts stay saved elsewhere; only this collection is deleted.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await api.deleteCollection(c.id);
            void qc.invalidateQueries({ queryKey: ["collections"] });
            router.back();
          } catch (e) {
            toast((e as Error).message);
          }
        },
      },
    ]);
  }

  const header = c ? (
    <View style={{ marginHorizontal: -7, paddingHorizontal: 20, paddingTop: 4, paddingBottom: 18, gap: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Icon name={c.isPublic ? "globe" : "lock"} size={14} color={colors.labelTertiary} />
        <Text variant="footnote" tone="tertiary">
          {c.isPublic ? "Public collection" : "Private — only you"} · {pluralize(c.itemCount, "post")}
        </Text>
      </View>
      <Text variant="display" accessibilityRole="header">
        {c.title}
      </Text>
      {c.description ? <Text variant="body" tone="secondary">{c.description}</Text> : null}
      <PressableScale
        onPress={() => router.push(paths.profile(c.owner.username))}
        accessibilityRole="link"
        accessibilityLabel={`By ${c.owner.displayName}`}
        style={{ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 36 }}
      >
        <Avatar name={c.owner.displayName} url={c.owner.avatarUrl} size={24} />
        <Text variant="subhead" tone="secondary">
          by {c.owner.displayName}
        </Text>
      </PressableScale>
      {isOwner ? (
        <View style={{ flexDirection: "row", gap: 8, paddingTop: 4 }}>
          <Button title="Edit" icon="edit" kind="secondary" compact onPress={() => router.push({ pathname: "/collection-form", params: { id: c.id } })} />
          <Button title="Delete" icon="trash" kind="destructive" compact onPress={remove} />
        </View>
      ) : null}
    </View>
  ) : null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen options={{ headerRight: () => (c ? <IconButton name="share" label="Share collection" onPress={share} /> : null) }} />
      {q.error ? (
        <ErrorState onRetry={() => void q.refetch()} />
      ) : !q.isPending && !c ? (
        <EmptyState icon="lock" title="This collection is private or no longer exists" />
      ) : (
        <MasonryFeed
          items={c?.posts ?? []}
          header={header}
          loading={q.isPending}
          refreshing={q.isRefetching}
          onRefresh={() => void q.refetch()}
          empty={<EmptyState icon="collections" title="Nothing in here yet" message={isOwner ? "Open any post and tap Collection to add it." : undefined} />}
        />
      )}
    </View>
  );
}
