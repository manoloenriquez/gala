import { useState } from "react";
import { ScrollView, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/auth/AuthProvider";
import { useBottomTabBarHeightSafe } from "@/hooks/useTabBarHeight";
import { api } from "@/lib/supabase";
import { useTheme } from "@/theme";
import { CollectionGrid } from "@/ui/CollectionGrid";
import { MasonryFeed } from "@/ui/MasonryFeed";
import { PlaceRow } from "@/ui/PlaceRow";
import { Segmented } from "@/ui/Segmented";
import { SignedOut } from "@/ui/SignedOut";
import { EmptyState, ErrorState } from "@/ui/States";
import { Text } from "@/ui/Text";

type Tab = "collections" | "posts" | "places";

export default function Saved() {
  const insets = useSafeAreaInsets();
  const bottom = useBottomTabBarHeightSafe();
  const { colors } = useTheme();
  const { userId, ready } = useAuth();
  const [tab, setTab] = useState<Tab>("collections");
  const collections = useQuery({ queryKey: ["collections", userId], queryFn: () => api.collectionsFor(userId!), enabled: !!userId });
  const posts = useQuery({ queryKey: ["saved", "posts", userId], queryFn: () => api.savedPosts(), enabled: !!userId && tab === "posts" });
  const places = useQuery({ queryKey: ["saved", "places", userId], queryFn: () => api.savedPlaces(), enabled: !!userId && tab === "places" });

  if (!ready) return null;
  if (!userId) {
    return <SignedOut icon="bookmark" title="Save what's worth trying" message="Keep posts and places for later, and organise them into collections you can share." reason="save" />;
  }

  const top = (
    <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 20, paddingBottom: 16, gap: 14 }}>
      <Text variant="title1" accessibilityRole="header">
        Saved
      </Text>
      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        options={[
          { value: "collections", label: "Collections" },
          { value: "posts", label: "Posts" },
          { value: "places", label: "Places" },
        ]}
      />
    </View>
  );

  if (tab === "posts") {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <MasonryFeed
          items={posts.data ?? []}
          header={<View style={{ marginHorizontal: -7 }}>{top}</View>}
          loading={posts.isPending}
          error={posts.error}
          onRetry={() => void posts.refetch()}
          refreshing={posts.isRefetching}
          onRefresh={() => void posts.refetch()}
          empty={<EmptyState icon="bookmark" title="No saved posts yet" message="Tap the bookmark on any post to keep it here." action={{ title: "Discover posts", onPress: () => router.navigate("/") }} />}
        />
      </View>
    );
  }

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ paddingBottom: bottom + 24 }}>
      {top}
      {tab === "collections" ? (
        collections.error ? (
          <ErrorState onRetry={() => void collections.refetch()} />
        ) : (
          <View style={{ gap: 18 }}>
            <CollectionGrid items={collections.data ?? []} onCreate={() => router.push("/collection-form")} />
            {collections.data && collections.data.length === 0 ? (
              <Text variant="footnote" tone="tertiary" center style={{ paddingHorizontal: 32 }}>
                Collections group saved posts — “Date nights”, “Work cafés”, “Rainy-day plans”. Make one public to share it.
              </Text>
            ) : null}
          </View>
        )
      ) : places.error ? (
        <ErrorState onRetry={() => void places.refetch()} />
      ) : places.data?.length ? (
        <View style={{ gap: 10, paddingHorizontal: 20 }}>
          {places.data.map((p) => (
            <PlaceRow key={p.id} place={p} />
          ))}
        </View>
      ) : places.isPending ? null : (
        <EmptyState icon="pin" title="No saved places" message="Use “Save place” on any place page." />
      )}
    </ScrollView>
  );
}
