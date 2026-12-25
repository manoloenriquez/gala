import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { formatRelativeTime, paths, type Profile } from "@gala/core";
import { usePostsFeed } from "@/hooks/usePostsFeed";
import { api } from "@/lib/supabase";
import { radius, useTheme } from "@/theme";
import { Avatar } from "./Avatar";
import { CollectionGrid } from "./CollectionGrid";
import { MasonryFeed } from "./MasonryFeed";
import { PressableScale } from "./Pressable";
import { SampleBadge } from "./SampleBadge";
import { Segmented } from "./Segmented";
import { EmptyState } from "./States";
import { Text } from "./Text";

type Tab = "posts" | "collections" | "review";
const STATUS_LABEL = { draft: "Draft", pending: "In review", rejected: "Not approved", removed: "Removed", published: "Published" } as const;

/** Shared by the public profile route and the signed-in Profile tab. */
export function ProfileView({ profile, isMe, actions, topInset }: { profile: Profile; isMe: boolean; actions?: ReactNode; topInset?: boolean }) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [tab, setTab] = useState<Tab>("posts");
  const posts = usePostsFeed({ sort: "new" }, { author: profile.id });
  const collections = useQuery({ queryKey: ["collections", profile.id], queryFn: () => api.collectionsFor(profile.id), enabled: tab === "collections" });
  const mine = useQuery({ queryKey: ["my-posts"], queryFn: () => api.myPosts(), enabled: isMe && tab === "review" });
  const inReview = (mine.data ?? []).filter((p) => p.status !== "published");

  const header = (
    <View style={{ marginHorizontal: -7, paddingTop: topInset ? insets.top + 12 : 8, paddingHorizontal: 20, paddingBottom: 16, gap: 14 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Avatar name={profile.displayName} url={profile.avatarUrl} size={76} />
        <View style={{ flexDirection: "row", gap: 6 }}>{actions}</View>
      </View>
      <View style={{ gap: 4 }}>
        <Text variant="title1" accessibilityRole="header">
          {profile.displayName}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text variant="callout" tone="secondary">
            @{profile.username}
          </Text>
          {profile.isSample ? <SampleBadge /> : null}
        </View>
      </View>
      {profile.bio ? <Text variant="body">{profile.bio}</Text> : null}
      {profile.isSample ? (
        <Text variant="footnote" tone="tertiary">
          Sample creator for the Gala preview — not a real person.
        </Text>
      ) : null}
      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        options={[
          { value: "posts", label: "Posts" },
          { value: "collections", label: "Collections" },
          ...(isMe ? [{ value: "review" as Tab, label: "Drafts & review" }] : []),
        ]}
      />
      {tab === "collections" ? (
        collections.isPending ? null : collections.data?.length ? (
          <View style={{ marginHorizontal: -20 }}>
            <CollectionGrid items={collections.data} />
          </View>
        ) : (
          <EmptyState icon="collections" title={isMe ? "No collections yet" : "No public collections"} message={isMe ? "Save posts into collections from any post." : undefined} />
        )
      ) : null}
      {tab === "review" ? (
        inReview.length ? (
          <View style={{ gap: 10 }}>
            {inReview.map((p) => (
              <PressableScale
                key={p.id}
                onPress={() => router.push(paths.post(p.id))}
                accessibilityRole="link"
                accessibilityLabel={`${p.title}, ${STATUS_LABEL[p.status]}`}
                style={{ flexDirection: "row", gap: 12, alignItems: "center", padding: 10, borderRadius: radius.lg, backgroundColor: colors.surfaceMuted }}
              >
                {p.cover ? (
                  <Image source={{ uri: p.cover.url }} style={{ width: 56, height: 56, borderRadius: radius.sm }} contentFit="cover" />
                ) : (
                  <View style={{ width: 56, height: 56, borderRadius: radius.sm, backgroundColor: colors.surfaceSunken }} />
                )}
                <View style={{ flex: 1, gap: 2 }}>
                  <Text variant="subhead" weight="600" numberOfLines={1}>
                    {p.title}
                  </Text>
                  <Text variant="footnote" tone={p.status === "rejected" ? "danger" : "secondary"} numberOfLines={2}>
                    {STATUS_LABEL[p.status]} · {formatRelativeTime(p.createdAt)}
                    {p.rejectionReason ? ` — ${p.rejectionReason}` : ""}
                  </Text>
                </View>
              </PressableScale>
            ))}
          </View>
        ) : mine.isPending ? null : (
          <EmptyState icon="check" title="Nothing waiting" message="Drafts and posts in review show up here." />
        )
      ) : null}
    </View>
  );

  return (
    <MasonryFeed
      items={tab === "posts" ? posts.items : []}
      header={header}
      loading={tab === "posts" && posts.isPending}
      error={tab === "posts" ? posts.error : null}
      onRetry={() => void posts.refetch()}
      refreshing={posts.isRefetching}
      onRefresh={() => {
        void posts.refetch();
        void collections.refetch();
        if (isMe) void mine.refetch();
      }}
      onEndReached={() => tab === "posts" && posts.hasNextPage && !posts.isFetchingNextPage && void posts.fetchNextPage()}
      fetchingMore={posts.isFetchingNextPage}
      empty={
        tab === "posts" ? (
          <EmptyState icon="image" title="No posts yet" message={isMe ? "Share a place worth trying — tap Post below." : undefined} />
        ) : (
          <View />
        )
      }
    />
  );
}
