import { type ReactElement } from "react";
import { ActivityIndicator, RefreshControl, View } from "react-native";
import { FlashList } from "@shopify/flash-list";
import { useBottomTabBarHeightSafe } from "@/hooks/useTabBarHeight";
import type { PostCard as Card } from "@gala/core";
import { useTheme } from "@/theme";
import { PostCard } from "./PostCard";
import { FeedSkeleton } from "./Skeleton";
import { EmptyState, ErrorState } from "./States";

export function MasonryFeed({
  items,
  header,
  loading,
  error,
  refreshing,
  onRefresh,
  onEndReached,
  fetchingMore,
  empty,
  onRetry,
  topInset = 0,
}: {
  items: Card[];
  header?: ReactElement | null;
  loading: boolean;
  error?: Error | null;
  refreshing?: boolean;
  onRefresh?: () => void;
  onEndReached?: () => void;
  fetchingMore?: boolean;
  empty?: ReactElement;
  onRetry?: () => void;
  topInset?: number;
}) {
  const { colors } = useTheme();
  const bottom = useBottomTabBarHeightSafe();
  return (
    <FlashList
      data={items}
      masonry
      numColumns={2}
      keyExtractor={(p) => p.id}
      renderItem={({ item }) => <PostCard post={item} />}
      ListHeaderComponent={header}
      contentContainerStyle={{ paddingHorizontal: 7, paddingBottom: bottom + 24, paddingTop: topInset }}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.6}
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.labelSecondary} progressViewOffset={topInset} /> : undefined}
      ListEmptyComponent={
        loading ? (
          <View style={{ paddingTop: 8 }}>
            <FeedSkeleton />
          </View>
        ) : error ? (
          <ErrorState message={error.message} onRetry={onRetry ?? (() => {})} />
        ) : (
          (empty ?? <EmptyState title="Nothing here yet" message="Try a different filter." />)
        )
      }
      ListFooterComponent={fetchingMore ? <ActivityIndicator style={{ marginVertical: 24 }} color={colors.labelSecondary} /> : null}
      showsVerticalScrollIndicator={false}
      contentInsetAdjustmentBehavior="never"
    />
  );
}
