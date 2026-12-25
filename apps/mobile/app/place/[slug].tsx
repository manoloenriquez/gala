import { useEffect, useState } from "react";
import { Linking, Platform, View, useWindowDimensions } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import * as WebBrowser from "expo-web-browser";
import { budgetInfo, directionsUrl, formatHours, paths } from "@gala/core";
import { useAuth } from "@/auth/AuthProvider";
import { usePostsFeed } from "@/hooks/usePostsFeed";
import { api } from "@/lib/supabase";
import { track } from "@/lib/analytics";
import { shareLink } from "@/lib/share";
import { radius, useTheme } from "@/theme";
import { Button, IconButton } from "@/ui/Button";
import { FloatingHeader } from "@/ui/FloatingHeader";
import { Icon } from "@/ui/Icon";
import { MasonryFeed } from "@/ui/MasonryFeed";
import { SampleBadge } from "@/ui/SampleBadge";
import { Skeleton } from "@/ui/Skeleton";
import { EmptyState, ErrorState } from "@/ui/States";
import { Text } from "@/ui/Text";
import { toast } from "@/ui/Toast";
import type { IconName } from "@gala/brand";

function InfoRow({ icon, label, children }: { icon: IconName; label: string; children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: "row", gap: 12, paddingVertical: 10 }} accessible accessibilityLabel={label}>
      <Icon name={icon} size={20} color={colors.labelSecondary} />
      <View style={{ flex: 1, gap: 2 }}>{children}</View>
    </View>
  );
}

export default function PlaceScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const { userId, requireAuth } = useAuth();
  const q = useQuery({ queryKey: ["place", slug, userId], queryFn: () => api.place(slug) });
  const place = q.data;
  const posts = usePostsFeed({}, { place: place?.id, enabled: !!place });
  const [saved, setSaved] = useState<boolean | null>(null);
  const isSaved = saved ?? place?.viewerSaved ?? false;

  useEffect(() => {
    if (place) track("place_viewed", { place_id: place.id });
  }, [place?.id]);

  if (q.isPending) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <FloatingHeader />
        <Skeleton height={320} r={0} />
        <View style={{ padding: 20, gap: 12 }}>
          <Skeleton height={30} width="60%" r={6} />
          <Skeleton height={14} width="40%" r={4} />
        </View>
      </View>
    );
  }
  if (q.error || !place) {
    return (
      <View style={{ flex: 1, justifyContent: "center", backgroundColor: colors.background }}>
        <FloatingHeader />
        {q.error ? <ErrorState message={q.error.message} onRetry={() => void q.refetch()} /> : <EmptyState icon="pin" title="Place not found" />}
      </View>
    );
  }

  // Prefer a post whose primary place is this one, so the hero actually shows this place.
  const hero = (posts.items.find((p) => p.place?.slug === place.slug) ?? posts.items[0])?.cover;
  const budget = budgetInfo(place.priceLevel);
  const hours = formatHours(place.hours, place.hoursVerified);
  const directions = directionsUrl(place, Platform.OS === "ios" ? "apple" : "google");
  const meta = [place.category?.name, place.neighborhood?.name].filter(Boolean).join(" · ");

  async function toggleSave() {
    if (!place || !requireAuth("save")) return;
    const next = !isSaved;
    setSaved(next);
    void Haptics.selectionAsync();
    try {
      await api.setPlaceSaved(place.id, next);
      if (next) track("place_saved", { place_id: place.id });
    } catch (e) {
      setSaved(!next);
      toast((e as Error).message);
    }
  }

  const header = (
    <View style={{ marginHorizontal: -7 }}>
      {hero ? (
        <Image source={{ uri: hero.url }} style={{ width, height: Math.round(width * 0.82), backgroundColor: hero.color ?? colors.surfaceMuted }} contentFit="cover" accessible={false} />
      ) : (
        <View style={{ width, height: 200, backgroundColor: colors.surfaceMuted, alignItems: "center", justifyContent: "center" }}>
          <Icon name="pin" size={36} color={colors.labelTertiary} />
        </View>
      )}
      <View style={{ padding: 20, gap: 14 }}>
        <View style={{ gap: 6 }}>
          {place.isSample ? <SampleBadge /> : null}
          <Text variant="title1" accessibilityRole="header">
            {place.name}
          </Text>
          {meta ? (
            <Text variant="callout" tone="secondary">
              {meta}
            </Text>
          ) : null}
        </View>
        {place.description ? <Text variant="body">{place.description}</Text> : null}

        <View style={{ flexDirection: "row", gap: 10 }}>
          {directions ? (
            <Button
              title="Directions"
              icon="directions"
              style={{ flex: 1 }}
              onPress={() => {
                track("directions_opened", { place_id: place.id });
                void Linking.openURL(directions);
              }}
            />
          ) : null}
          <Button title={isSaved ? "Saved" : "Save place"} icon={isSaved ? "bookmarkFill" : "bookmark"} kind="secondary" style={{ flex: 1 }} onPress={toggleSave} />
        </View>
        {place.websiteUrl || place.reservationUrl ? (
          <View style={{ flexDirection: "row", gap: 10 }}>
            {place.websiteUrl ? <Button title="Website" icon="link" kind="secondary" compact onPress={() => void WebBrowser.openBrowserAsync(place.websiteUrl!)} /> : null}
            {place.reservationUrl ? <Button title="Reserve" icon="calendar" kind="secondary" compact onPress={() => void WebBrowser.openBrowserAsync(place.reservationUrl!)} /> : null}
          </View>
        ) : null}

        <View style={{ borderRadius: radius.lg, backgroundColor: colors.surfaceMuted, paddingHorizontal: 14, paddingVertical: 4 }}>
          {place.address ? (
            <InfoRow icon="pin" label={`Address: ${place.address}`}>
              <Text variant="callout">{place.address}</Text>
            </InfoRow>
          ) : null}
          {budget ? (
            <InfoRow icon="info" label={`Price: ${budget.label} per person${place.priceVerified ? "" : ", not verified"}`}>
              <Text variant="callout">
                {budget.symbol} · {budget.label} per person
              </Text>
              {!place.priceVerified ? (
                <Text variant="footnote" tone="tertiary">
                  {place.priceNote ?? "Not verified — prices may differ."}
                </Text>
              ) : null}
            </InfoRow>
          ) : null}
          {hours ? (
            <InfoRow icon="calendar" label={hours.label}>
              <Text variant="footnote" tone={place.hoursVerified ? "secondary" : "tertiary"}>
                {hours.label}
              </Text>
              {hours.lines.map((l) => (
                <Text key={l} variant="callout">
                  {l}
                </Text>
              ))}
            </InfoRow>
          ) : (
            <InfoRow icon="calendar" label="Opening hours not listed">
              <Text variant="callout" tone="secondary">
                Opening hours not listed — check before you go.
              </Text>
            </InfoRow>
          )}
        </View>

        <Text variant="title3" style={{ paddingTop: 10 }} accessibilityRole="header">
          Posts about {place.name}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FloatingHeader right={<IconButton name="share" label="Share place" filled tint={colors.chrome} onPress={() => void shareLink(paths.place(place.slug), place.name)} />} />
      <MasonryFeed
        items={posts.items}
        header={header}
        loading={posts.isPending}
        error={posts.error}
        onRetry={() => void posts.refetch()}
        onEndReached={() => posts.hasNextPage && !posts.isFetchingNextPage && void posts.fetchNextPage()}
        fetchingMore={posts.isFetchingNextPage}
        empty={<EmptyState icon="image" title="No posts yet" message="Been here? Share what it's like." />}
      />
    </View>
  );
}
