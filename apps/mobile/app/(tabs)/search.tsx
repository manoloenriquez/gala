import { useCallback, useEffect, useMemo, useState } from "react";
import { Keyboard, ScrollView, TextInput, View } from "react-native";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Location from "expo-location";
import { BUDGETS, OCCASIONS, describeFilters, hasActiveFilters, parseFilters, type SearchFilters } from "@gala/core";
import { usePostsFeed } from "@/hooks/usePostsFeed";
import { useReference } from "@/hooks/useReference";
import { api } from "@/lib/supabase";
import { track } from "@/lib/analytics";
import { addRecentSearch, clearRecentSearches, getRecentSearches } from "@/lib/recent-searches";
import { radius, useTheme } from "@/theme";
import { Chip } from "@/ui/Chip";
import { ChipRow } from "@/ui/ChipRow";
import { Icon } from "@/ui/Icon";
import { MasonryFeed } from "@/ui/MasonryFeed";
import { PressableScale } from "@/ui/Pressable";
import { EmptyState } from "@/ui/States";
import { Text } from "@/ui/Text";
import { toast } from "@/ui/Toast";

const SUGGESTED = ["date night", "matcha", "rainy day", "sisig", "free", "work-friendly", "ube", "museum"];

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export default function Search() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const params = useLocalSearchParams<Record<string, string>>();
  const { categories, neighborhoods } = useReference();
  const [text, setText] = useState("");
  const [filters, setFilters] = useState<SearchFilters>({});
  const [locating, setLocating] = useState(false);
  const q = useDebounced(text.trim(), 250);

  // Deep links / tag taps land here with query params (e.g. /search?tags=coffee).
  const paramKey = JSON.stringify(params);
  useEffect(() => {
    const incoming = parseFilters(params as Record<string, string>);
    if (Object.keys(incoming).length) {
      setFilters({ ...incoming, q: undefined });
      setText(incoming.q ?? "");
    }
  }, [paramKey]);

  const effective = useMemo<SearchFilters>(() => ({ ...filters, q: q || undefined }), [filters, q]);
  const active = hasActiveFilters(effective);
  const feed = usePostsFeed(effective, { enabled: active });

  const recent = useQuery({ queryKey: ["recent-searches"], queryFn: getRecentSearches });
  const tags = useQuery({ queryKey: ["popular-tags"], queryFn: () => api.popularTags(10), staleTime: 300_000 });
  useFocusEffect(useCallback(() => void recent.refetch(), [recent]));

  useEffect(() => {
    if (!active) return;
    track("search_performed", {
      has_query: Boolean(effective.q),
      category: effective.category ?? null,
      neighborhood: effective.neighborhood ?? null,
      occasion: effective.occasion ?? null,
      budget: effective.budget ?? null,
      near: effective.lat != null,
    });
  }, [JSON.stringify(effective)]);

  const set = <K extends keyof SearchFilters>(k: K, v: SearchFilters[K]) => setFilters((f) => ({ ...f, [k]: v }));

  async function toggleNearMe() {
    if (filters.lat != null) return setFilters((f) => ({ ...f, lat: undefined, lng: undefined, radius: undefined }));
    setLocating(true);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (!perm.granted) return toast("Location is off for Gala. You can turn it on in Settings.");
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setFilters((f) => ({ ...f, lat: pos.coords.latitude, lng: pos.coords.longitude, radius: 2000 }));
    } catch {
      toast("Couldn't get your location right now.");
    } finally {
      setLocating(false);
    }
  }

  const summary = describeFilters(effective, { categories, neighborhoods });

  const filterRows = (
    <View style={{ gap: 10, paddingBottom: 6 }}>
      <ChipRow label="Category" options={categories.map((c) => ({ value: c.slug, label: c.name }))} value={filters.category} onChange={(v) => set("category", v)} />
      <ChipRow label="Area" options={neighborhoods.map((n) => ({ value: n.slug, label: n.name }))} value={filters.neighborhood} onChange={(v) => set("neighborhood", v)} />
      <ChipRow label="Occasion" options={OCCASIONS.map((o) => ({ value: o.slug, label: o.label }))} value={filters.occasion} onChange={(v) => set("occasion", v)} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }} accessibilityLabel="Budget per person and distance">
        <Chip label={locating ? "Locating…" : "Near me"} selected={filters.lat != null} onPress={toggleNearMe} accessibilityLabel="Places near me" />
        {BUDGETS.map((b) => (
          <Chip
            key={b.level}
            label={`Up to ${b.symbol}`}
            accessibilityLabel={`Budget up to ${b.label} per person`}
            selected={filters.budget === b.level}
            onPress={() => set("budget", filters.budget === b.level ? undefined : b.level)}
          />
        ))}
      </ScrollView>
    </View>
  );

  const header = (
    <View style={{ marginHorizontal: -7, gap: 14, paddingBottom: 12 }}>
      {filterRows}
      {active ? (
        <View style={{ paddingHorizontal: 20, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text variant="footnote" tone="secondary" style={{ flex: 1 }} numberOfLines={2} accessibilityLiveRegion="polite">
            {feed.isPending ? "Searching…" : `${feed.items.length}${feed.hasNextPage ? "+" : ""} results · ${summary}`}
          </Text>
          <PressableScale
            onPress={() => {
              setFilters({});
              setText("");
            }}
            accessibilityRole="button"
            style={{ minHeight: 36, justifyContent: "center", paddingLeft: 12 }}
          >
            <Text variant="footnote" tone="accent" weight="600">
              Clear all
            </Text>
          </PressableScale>
        </View>
      ) : (
        <View style={{ paddingHorizontal: 20, gap: 22, paddingTop: 6 }}>
          {recent.data?.length ? (
            <View style={{ gap: 10 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text variant="title3" accessibilityRole="header">
                  Recent
                </Text>
                <PressableScale onPress={() => clearRecentSearches().then(() => recent.refetch())} accessibilityRole="button" accessibilityLabel="Clear recent searches" style={{ minHeight: 36, justifyContent: "center" }}>
                  <Text variant="footnote" tone="secondary">
                    Clear
                  </Text>
                </PressableScale>
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {recent.data.map((r) => (
                  <Chip key={r} label={r} onPress={() => setText(r)} />
                ))}
              </View>
            </View>
          ) : null}
          <View style={{ gap: 10 }}>
            <Text variant="title3" accessibilityRole="header">
              Try searching for
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {SUGGESTED.map((s) => (
                <Chip key={s} label={s} onPress={() => setText(s)} />
              ))}
            </View>
          </View>
          {tags.data?.length ? (
            <View style={{ gap: 10 }}>
              <Text variant="title3" accessibilityRole="header">
                Popular tags
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {tags.data.map((t) => (
                  <Chip key={t} label={`#${t}`} onPress={() => set("tags", [t])} />
                ))}
              </View>
            </View>
          ) : null}
        </View>
      )}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 12, gap: 12 }}>
        <Text variant="title1" accessibilityRole="header">
          Search
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: colors.surfaceMuted, borderRadius: radius.md, paddingHorizontal: 12, minHeight: 44, gap: 8 }}>
          <Icon name="search" size={18} color={colors.labelSecondary} />
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Places, food, tags, neighbourhoods"
            placeholderTextColor={colors.labelTertiary}
            returnKeyType="search"
            onSubmitEditing={() => {
              void addRecentSearch(text);
              Keyboard.dismiss();
            }}
            autoCorrect={false}
            accessibilityLabel="Search"
            style={{ flex: 1, color: colors.label, fontSize: 16, paddingVertical: 10 }}
          />
          {text ? (
            <PressableScale onPress={() => setText("")} accessibilityRole="button" accessibilityLabel="Clear search text" hitSlop={10}>
              <Icon name="close" size={16} color={colors.labelSecondary} />
            </PressableScale>
          ) : null}
        </View>
      </View>
      <MasonryFeed
        items={active ? feed.items : []}
        header={header}
        loading={active && feed.isPending}
        error={active ? feed.error : null}
        onRetry={() => void feed.refetch()}
        onEndReached={() => feed.hasNextPage && !feed.isFetchingNextPage && void feed.fetchNextPage()}
        fetchingMore={feed.isFetchingNextPage}
        empty={
          active ? (
            <EmptyState icon="search" title="No matches" message="Try fewer filters or a different word." />
          ) : (
            <View />
          )
        }
      />
    </View>
  );
}
