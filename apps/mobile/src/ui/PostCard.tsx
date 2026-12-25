import { memo } from "react";
import { View } from "react-native";
import { Image } from "expo-image";
import { useReducedMotion } from "react-native-reanimated";
import { router } from "expo-router";
import { cardAspectRatio, formatCount, paths, type PostCard as Card } from "@gala/core";
import { usePostSave } from "@/hooks/useSaved";
import { radius, useTheme } from "@/theme";
import { Avatar } from "./Avatar";
import { Icon } from "./Icon";
import { PressableScale } from "./Pressable";
import { SampleBadge } from "./SampleBadge";
import { Text } from "./Text";

function PostCardImpl({ post }: { post: Card }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const { saved, count, toggle } = usePostSave(post.id, post.viewerSaved, post.saveCount);
  const ratio = cardAspectRatio(post.cover?.width, post.cover?.height);
  return (
    <View style={{ paddingHorizontal: 5, paddingBottom: 18 }}>
      <PressableScale
        onPress={() => router.push(paths.post(post.id))}
        accessibilityRole="link"
        accessibilityLabel={`${post.title}, by ${post.author.displayName}${post.place ? `, at ${post.place.name}` : ""}${post.isSample ? ", sample post" : ""}`}
      >
        <View style={{ borderRadius: radius.md, overflow: "hidden", backgroundColor: post.cover?.color ?? colors.surfaceMuted }}>
          {post.cover ? (
            <Image
              source={{ uri: post.cover.url }}
              style={{ width: "100%", aspectRatio: ratio }}
              contentFit="cover"
              transition={reduced ? 0 : 180}
              recyclingKey={post.id}
              accessible={false}
            />
          ) : (
            <View style={{ width: "100%", aspectRatio: ratio }} />
          )}
          <View style={{ position: "absolute", top: 8, left: 8, right: 8, flexDirection: "row", justifyContent: "space-between" }}>
            {post.isSample ? <SampleBadge overlay /> : <View />}
            {post.mediaCount > 1 ? (
              <View style={{ backgroundColor: "rgba(14,13,12,0.45)", borderRadius: 10, padding: 3 }} accessible={false}>
                <Icon name="image" size={14} color="#fff" strokeWidth={2} />
              </View>
            ) : null}
          </View>
        </View>
        <Text variant="subhead" weight="600" numberOfLines={2} style={{ marginTop: 8, paddingHorizontal: 2 }}>
          {post.title}
        </Text>
      </PressableScale>
      <View style={{ flexDirection: "row", alignItems: "center", marginTop: 6, paddingLeft: 2, gap: 6 }}>
        <PressableScale
          onPress={() => router.push(paths.profile(post.author.username))}
          accessibilityRole="link"
          accessibilityLabel={`${post.author.displayName}'s profile`}
          style={{ flexDirection: "row", alignItems: "center", gap: 6, flex: 1, minHeight: 32 }}
        >
          <Avatar name={post.author.displayName} url={post.author.avatarUrl} size={18} />
          <Text variant="footnote" tone="secondary" numberOfLines={1} style={{ flexShrink: 1 }}>
            {post.author.displayName}
          </Text>
        </PressableScale>
        <PressableScale
          onPress={toggle}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={saved ? "Remove from saved" : "Save"}
          accessibilityState={{ selected: saved }}
          accessibilityValue={{ text: `${count} saves` }}
          style={{ flexDirection: "row", alignItems: "center", gap: 3, minHeight: 32, paddingHorizontal: 2 }}
        >
          <Icon name={saved ? "bookmarkFill" : "bookmark"} size={16} color={saved ? colors.accent : colors.labelSecondary} />
          {count > 0 ? (
            <Text variant="footnote" tone="secondary" maxFontSizeMultiplier={1.3}>
              {formatCount(count)}
            </Text>
          ) : null}
        </PressableScale>
      </View>
    </View>
  );
}

export const PostCard = memo(PostCardImpl);
