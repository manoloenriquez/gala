import { useEffect, useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { SearchFilters } from "@gala/core";
import { usePostsFeed } from "@/hooks/usePostsFeed";
import { useReference } from "@/hooks/useReference";
import { track } from "@/lib/analytics";
import { useTheme } from "@/theme";
import { IconButton } from "@/ui/Button";
import { ChipRow } from "@/ui/ChipRow";
import { Icon } from "@/ui/Icon";
import { MasonryFeed } from "@/ui/MasonryFeed";
import { PickerSheet } from "@/ui/PickerSheet";
import { PressableScale } from "@/ui/Pressable";
import { EmptyState } from "@/ui/States";
import { Text } from "@/ui/Text";

export default function Discover() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { categories, neighborhoods } = useReference();
  const [filters, setFilters] = useState<SearchFilters>({});
  const [pickerOpen, setPickerOpen] = useState(false);
  const feed = usePostsFeed(filters);

  useEffect(() => {
    track("feed_viewed", { category: filters.category ?? null, neighborhood: filters.neighborhood ?? null });
  }, [filters.category, filters.neighborhood]);

  const hood = neighborhoods.find((n) => n.slug === filters.neighborhood);

  const header = (
    <View style={{ paddingTop: insets.top + 6, paddingBottom: 14, gap: 14, marginHorizontal: -7 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingLeft: 20, paddingRight: 8 }}>
        <View>
          <Text variant="display" italic accessibilityRole="header" accessibilityLabel="Gala, discover">
            gala
          </Text>
          <PressableScale
            onPress={() => setPickerOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={`Area: ${hood?.name ?? "BGC and Makati"}. Change area`}
            style={{ flexDirection: "row", alignItems: "center", gap: 2, minHeight: 32 }}
          >
            <Icon name="pin" size={15} color={colors.labelSecondary} />
            <Text variant="subhead" tone="secondary">
              {hood ? `${hood.name}, ${hood.city}` : "BGC & Makati"}
            </Text>
            <Icon name="chevronDown" size={14} color={colors.labelSecondary} />
          </PressableScale>
        </View>
        <IconButton name="search" label="Search" onPress={() => router.navigate("/search")} />
      </View>
      <ChipRow
        label="Categories"
        allLabel="For you"
        options={categories.map((c) => ({ value: c.slug, label: c.name }))}
        value={filters.category}
        onChange={(category) => setFilters((f) => ({ ...f, category }))}
      />
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <MasonryFeed
        items={feed.items}
        header={header}
        loading={feed.isPending}
        error={feed.error}
        refreshing={feed.isRefetching && !feed.isFetchingNextPage}
        onRefresh={() => void feed.refetch()}
        onRetry={() => void feed.refetch()}
        onEndReached={() => feed.hasNextPage && !feed.isFetchingNextPage && void feed.fetchNextPage()}
        fetchingMore={feed.isFetchingNextPage}
        empty={
          <EmptyState
            title="No posts here yet"
            message="Try another category or area — or be the first to share one."
            action={{ title: "Show everything", onPress: () => setFilters({}) }}
          />
        }
      />
      <PickerSheet
        visible={pickerOpen}
        title="Area"
        value={filters.neighborhood}
        options={[{ value: undefined, label: "All of BGC & Makati" }, ...neighborhoods.map((n) => ({ value: n.slug, label: n.name, detail: n.city }))]}
        onSelect={(neighborhood) => setFilters((f) => ({ ...f, neighborhood }))}
        onClose={() => setPickerOpen(false)}
      />
    </View>
  );
}
