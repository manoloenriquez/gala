import { useEffect } from "react";
import { ActionSheetIOS, Alert, Platform, ScrollView, StyleSheet, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { budgetInfo, formatCount, formatRelativeTime, occasionLabel, paths } from "@gala/core";
import { useAuth } from "@/auth/AuthProvider";
import { usePostSave } from "@/hooks/useSaved";
import { api } from "@/lib/supabase";
import { track } from "@/lib/analytics";
import { shareLink } from "@/lib/share";
import { radius, useTheme } from "@/theme";
import { Avatar } from "@/ui/Avatar";
import { Button, IconButton } from "@/ui/Button";
import { Carousel } from "@/ui/Carousel";
import { Chip } from "@/ui/Chip";
import { FloatingHeader } from "@/ui/FloatingHeader";
import { Icon } from "@/ui/Icon";
import { PlaceRow } from "@/ui/PlaceRow";
import { PressableScale } from "@/ui/Pressable";
import { SampleBadge } from "@/ui/SampleBadge";
import { Skeleton } from "@/ui/Skeleton";
import { EmptyState, ErrorState } from "@/ui/States";
import { Text } from "@/ui/Text";
import { toast } from "@/ui/Toast";

const STATUS_COPY: Record<string, { title: string; body: string }> = {
  draft: { title: "Draft", body: "Only you can see this. Submit it when you're ready." },
  pending: { title: "Waiting for review", body: "Our team reviews new posts before they go public — usually within a day." },
  rejected: { title: "Not published", body: "This post wasn't approved." },
  removed: { title: "Removed", body: "This post was removed after review." },
};

export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { userId, requireAuth } = useAuth();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["post", id, userId], queryFn: () => api.post(id) });
  const post = q.data;
  const save = usePostSave(id, post?.viewerSaved ?? false, post?.saveCount ?? 0);

  useEffect(() => {
    if (post?.status === "published") track("post_opened", { post_id: post.id });
  }, [post?.id, post?.status]);

  if (q.isPending) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <FloatingHeader />
        <Skeleton height={480} r={0} />
        <View style={{ padding: 20, gap: 12 }}>
          <Skeleton height={28} width="70%" r={6} />
          <Skeleton height={14} r={4} />
          <Skeleton height={14} width="85%" r={4} />
        </View>
      </View>
    );
  }
  if (q.error) {
    return (
      <View style={{ flex: 1, justifyContent: "center", backgroundColor: colors.background }}>
        <FloatingHeader />
        <ErrorState message={q.error.message} onRetry={() => void q.refetch()} />
      </View>
    );
  }
  if (!post) {
    return (
      <View style={{ flex: 1, justifyContent: "center", backgroundColor: colors.background }}>
        <FloatingHeader />
        <EmptyState icon="info" title="This post isn't available" message="It may have been removed or is still waiting for review." />
      </View>
    );
  }

  const mine = post.author.id === userId;
  const budget = budgetInfo(post.budget);
  const meta = [post.category.name, budget ? `${budget.symbol} ${budget.label}` : null, ...post.occasions.map(occasionLabel)].filter(Boolean);
  const credits = [...new Set(post.media.map((m) => m.credit).filter(Boolean))] as string[];

  async function share() {
    if (!post) return;
    if (await shareLink(paths.post(post.id), post.title)) track("post_shared", { post_id: post.id });
  }

  function more() {
    if (!post) return;
    const options = mine ? ["Delete post", "Cancel"] : ["Report post", "Cancel"];
    const run = (i: number) => {
      if (i !== 0) return;
      if (mine) {
        Alert.alert("Delete this post?", "This can't be undone.", [
          { text: "Cancel", style: "cancel" },
          {
            text: "Delete",
            style: "destructive",
            onPress: async () => {
              try {
                await api.deletePost(post.id);
                void qc.invalidateQueries();
                toast("Post deleted");
                router.back();
              } catch (e) {
                toast((e as Error).message);
              }
            },
          },
        ]);
      } else if (requireAuth("report")) {
        router.push({ pathname: "/report", params: { postId: post.id } });
      }
    };
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions({ options, cancelButtonIndex: 1, destructiveButtonIndex: 0 }, run);
    } else {
      Alert.alert(post.title, undefined, [
        { text: options[0]!, style: "destructive", onPress: () => run(0) },
        { text: "Cancel", style: "cancel" },
      ]);
    }
  }

  const status = post.status !== "published" ? STATUS_COPY[post.status] : null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FloatingHeader
        right={
          <>
            {post.status === "published" ? <IconButton name="share" label="Share" filled tint={colors.chrome} onPress={share} /> : null}
            <IconButton name="more" label="More options" filled tint={colors.chrome} onPress={more} />
          </>
        }
      />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 110 }} contentInsetAdjustmentBehavior="never">
        <Carousel images={post.media} labels={post.media.map((m) => m.altText)} />
        {credits.length ? (
          <Text variant="caption" tone="tertiary" style={{ paddingHorizontal: 20, paddingTop: 8, fontWeight: "400" }}>
            {credits.join("\n")}
          </Text>
        ) : null}

        <View style={{ paddingHorizontal: 20, paddingTop: 18, gap: 16 }}>
          {status ? (
            <View style={{ padding: 14, borderRadius: radius.lg, backgroundColor: colors.accentSoft, gap: 4 }} accessibilityRole="summary">
              <Text variant="subhead" weight="600">
                {status.title}
              </Text>
              <Text variant="footnote" tone="secondary">
                {post.rejectionReason ? `${status.body} Reason: ${post.rejectionReason}` : status.body}
              </Text>
            </View>
          ) : null}

          <PressableScale
            onPress={() => router.push(paths.profile(post.author.username))}
            accessibilityRole="link"
            accessibilityLabel={`${post.author.displayName}, view profile`}
            style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 }}
          >
            <Avatar name={post.author.displayName} url={post.author.avatarUrl} size={36} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Text variant="subhead" weight="600">
                  {post.author.displayName}
                </Text>
                {post.isSample ? <SampleBadge /> : null}
              </View>
              <Text variant="footnote" tone="tertiary">
                @{post.author.username}
                {post.publishedAt ? ` · ${formatRelativeTime(post.publishedAt)}` : ""}
              </Text>
            </View>
          </PressableScale>

          <Text variant="title1" accessibilityRole="header">
            {post.title}
          </Text>
          {post.caption ? <Text variant="body">{post.caption}</Text> : null}

          {meta.length ? (
            <Text variant="footnote" tone="secondary">
              {meta.join("  ·  ")}
            </Text>
          ) : null}

          {post.tags.length ? (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {post.tags.map((t) => (
                <Chip key={t} label={`#${t}`} accessibilityLabel={`Search tag ${t}`} onPress={() => router.navigate({ pathname: "/search", params: { tags: t } })} />
              ))}
            </View>
          ) : null}

          {post.places.length ? (
            <View style={{ gap: 10, paddingTop: 8 }}>
              <Text variant="title3" accessibilityRole="header">
                {post.places.length > 1 ? "Places in this post" : "Where"}
              </Text>
              {post.places.map((p) => (
                <PlaceRow key={p.id} place={p} />
              ))}
            </View>
          ) : null}

          {post.isSample ? (
            <Text variant="footnote" tone="tertiary" style={{ paddingTop: 8 }}>
              This is sample content for the Gala preview. The creator and their experiences are fictional.
            </Text>
          ) : null}
        </View>
      </ScrollView>

      {post.status === "published" ? (
        <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.separator }}>
          <BlurView tint={isDark ? "systemChromeMaterialDark" : "systemChromeMaterialLight"} intensity={90} style={StyleSheet.absoluteFill} />
          <View style={{ flexDirection: "row", gap: 10, paddingHorizontal: 16, paddingTop: 10, paddingBottom: insets.bottom + 10, alignItems: "center" }}>
            <PressableScale
              onPress={save.toggle}
              accessibilityRole="button"
              accessibilityLabel={save.saved ? "Remove from saved" : "Save"}
              accessibilityState={{ selected: save.saved }}
              style={{
                flex: 1,
                minHeight: 48,
                borderRadius: radius.md,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                backgroundColor: save.saved ? colors.accentSoft : colors.accent,
              }}
            >
              <Icon name={save.saved ? "bookmarkFill" : "bookmark"} size={20} color={save.saved ? colors.accent : colors.onAccent} />
              <Text variant="callout" weight="600" style={{ color: save.saved ? colors.accent : colors.onAccent }}>
                {save.saved ? "Saved" : "Save"}
                {save.count ? ` · ${formatCount(save.count)}` : ""}
              </Text>
            </PressableScale>
            <Button
              title="Collection"
              icon="collections"
              kind="secondary"
              onPress={() => requireAuth("save") && router.push({ pathname: "/save-to", params: { postId: post.id } })}
              accessibilityHint="Add this post to one of your collections"
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}
