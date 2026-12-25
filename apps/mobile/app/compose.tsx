import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { Image } from "expo-image";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { BUDGETS, MEDIA_LIMITS, OCCASIONS, budgetInfo, occasionLabel, tagSchema } from "@gala/core";
import { useAuth } from "@/auth/AuthProvider";
import { useCompose } from "@/features/compose/useCompose";
import { useReference } from "@/hooks/useReference";
import { api } from "@/lib/supabase";
import { track } from "@/lib/analytics";
import { radius, useTheme } from "@/theme";
import { Avatar } from "@/ui/Avatar";
import { Button, IconButton } from "@/ui/Button";
import { Carousel } from "@/ui/Carousel";
import { Chip } from "@/ui/Chip";
import { Icon } from "@/ui/Icon";
import { PressableScale } from "@/ui/Pressable";
import { SignedOut } from "@/ui/SignedOut";
import { Text } from "@/ui/Text";
import { TextField } from "@/ui/TextField";

type Step = "edit" | "preview" | "done";

function Section({ title, children, hint }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <View>
        <Text variant="subhead" weight="600" accessibilityRole="header">
          {title}
        </Text>
        {hint ? (
          <Text variant="footnote" tone="tertiary">
            {hint}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}

export default function Compose() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { userId, profile, suspended } = useAuth();
  const qc = useQueryClient();
  const { categories } = useReference();
  const c = useCompose(userId);
  const [step, setStep] = useState<Step>("edit");
  const [submitted, setSubmitted] = useState<"pending" | "draft">("pending");
  const [tagInput, setTagInput] = useState("");
  const [placeQuery, setPlaceQuery] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebounced(placeQuery.trim()), 250);
    return () => clearTimeout(t);
  }, [placeQuery]);
  const placeResults = useQuery({ queryKey: ["place-search", debounced], queryFn: () => api.searchPlaces(debounced, 6), enabled: debounced.length >= 2 });

  function close() {
    if (step === "done" || !c.dirty) return router.back();
    Alert.alert("Discard this post?", "Your photos and text will be lost.", [
      { text: "Keep editing", style: "cancel" },
      {
        text: "Discard",
        style: "destructive",
        onPress: async () => {
          await c.discard();
          router.back();
        },
      },
    ]);
  }

  function addTag() {
    const parts = tagInput.split(/[\s,]+/).filter(Boolean);
    const next = [...c.fields.tags];
    for (const p of parts) {
      const r = tagSchema.safeParse(p);
      if (r.success && !next.includes(r.data) && next.length < 10) next.push(r.data);
    }
    c.set("tags", next);
    setTagInput("");
  }

  async function finish(submit: boolean) {
    const ok = await c.save(submit);
    if (!ok) return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (submit) track("post_submitted", { photos: c.photos.length, places: c.fields.places.length });
    void qc.invalidateQueries({ queryKey: ["my-posts"] });
    setSubmitted(submit ? "pending" : "draft");
    setStep("done");
  }

  // Deep links can land here signed out; the tab button gates, this covers everything else.
  if (!userId) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={{ position: "absolute", top: insets.top + 4, left: 8, zIndex: 1 }}>
          <IconButton name="close" label="Close" onPress={() => router.back()} />
        </View>
        <SignedOut icon="create" title="Share a find" message="Sign in to post photos of places worth trying." reason="post" />
      </View>
    );
  }

  if (suspended) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, padding: 24, paddingTop: insets.top + 24, gap: 16 }}>
        <IconButton name="close" label="Close" onPress={() => router.back()} />
        <Text variant="title2">Posting is paused for your account</Text>
        <Text variant="callout" tone="secondary">
          A moderator suspended posting on this account. Contact support if you think this is a mistake.
        </Text>
      </View>
    );
  }

  if (step === "done") {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + 80, paddingHorizontal: 28, alignItems: "center", gap: 14 }}>
        <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.accentSoft, alignItems: "center", justifyContent: "center" }}>
          <Icon name="check" size={34} color={colors.accent} strokeWidth={2.25} />
        </View>
        <Text variant="title1" center accessibilityRole="header">
          {submitted === "pending" ? "Submitted for review" : "Draft saved"}
        </Text>
        <Text variant="callout" tone="secondary" center>
          {submitted === "pending"
            ? "Thanks for sharing! A moderator checks every new post before it appears in Discover — usually within a day. You'll find it under Profile → Drafts & review until then."
            : "Only you can see drafts. Find it under Profile → Drafts & review."}
        </Text>
        <Button title="Done" onPress={() => router.back()} style={{ alignSelf: "stretch", marginTop: 12 }} />
      </View>
    );
  }

  const header = (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 8, paddingTop: insets.top + 4, paddingBottom: 6 }}>
      {step === "preview" ? (
        <IconButton name="chevronLeft" label="Back to editing" onPress={() => setStep("edit")} />
      ) : (
        <IconButton name="close" label="Close" onPress={close} />
      )}
      <Text variant="title3">{step === "preview" ? "Preview" : "New post"}</Text>
      {step === "edit" ? (
        <Button title="Preview" kind="plain" compact onPress={() => c.validateFields() && setStep("preview")} />
      ) : (
        <View style={{ width: 44 }} />
      )}
    </View>
  );

  if (step === "preview") {
    const cat = categories.find((x) => x.id === c.fields.categoryId);
    const budget = budgetInfo(c.fields.budget);
    const meta = [cat?.name, budget ? `${budget.symbol} ${budget.label}` : null, ...c.fields.occasions.map(occasionLabel)].filter(Boolean);
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        {header}
        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 260 }}>
          <Carousel images={c.photos.map((p) => ({ url: p.uri, width: p.width, height: p.height, color: null }))} />
          <View style={{ padding: 20, gap: 14 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Avatar name={profile?.displayName ?? "You"} url={profile?.avatarUrl ?? null} size={32} />
              <Text variant="subhead" weight="600">
                {profile?.displayName ?? "You"}
              </Text>
            </View>
            <Text variant="title1">{c.fields.title}</Text>
            {c.fields.caption ? <Text variant="body">{c.fields.caption}</Text> : null}
            {meta.length ? (
              <Text variant="footnote" tone="secondary">
                {meta.join("  ·  ")}
              </Text>
            ) : null}
            {c.fields.tags.length ? (
              <Text variant="callout" tone="accent">
                {c.fields.tags.map((t) => `#${t}`).join("  ")}
              </Text>
            ) : null}
            {c.fields.places.map((p) => (
              <View key={p.id} style={{ flexDirection: "row", gap: 10, alignItems: "center", padding: 12, borderRadius: radius.lg, backgroundColor: colors.surfaceMuted }}>
                <Icon name="pin" size={18} color={colors.accent} />
                <Text variant="callout" weight="600">
                  {p.name}
                </Text>
                {p.neighborhood ? (
                  <Text variant="footnote" tone="secondary">
                    {p.neighborhood}
                  </Text>
                ) : null}
              </View>
            ))}
          </View>
        </ScrollView>
        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: colors.background,
            padding: 16,
            paddingBottom: insets.bottom + 12,
            gap: 10,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: colors.separator,
          }}
        >
          {c.errors._form ? (
            <Text variant="footnote" tone="danger" accessibilityLiveRegion="assertive">
              {c.errors._form}
            </Text>
          ) : null}
          {c.progress ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, justifyContent: "center", minHeight: 48 }} accessibilityLiveRegion="polite">
              <ActivityIndicator color={colors.labelSecondary} />
              <Text variant="callout" tone="secondary">
                {c.progress.label}…
              </Text>
            </View>
          ) : (
            <>
              <Button title={c.errors._form ? "Try again" : "Submit for review"} icon="check" onPress={() => finish(true)} />
              <Button title="Save as draft" kind="secondary" onPress={() => finish(false)} />
              <Text variant="footnote" tone="tertiary" center>
                Posts are reviewed before they appear publicly.
              </Text>
            </>
          )}
        </View>
      </View>
    );
  }

  const canAdd = c.photos.length < MEDIA_LIMITS.maxImagesPerPost;
  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: colors.background }}>
      {header}
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40, gap: 24 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
        <View style={{ gap: 8 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}>
            {c.photos.map((p, i) => (
              <View
                key={p.key}
                accessible
                accessibilityLabel={`Photo ${i + 1} of ${c.photos.length}${i === 0 ? ", cover" : ""}`}
                accessibilityActions={[
                  { name: "moveLeft", label: "Move earlier" },
                  { name: "moveRight", label: "Move later" },
                  { name: "delete", label: "Remove photo" },
                ]}
                onAccessibilityAction={(e) => {
                  if (e.nativeEvent.actionName === "moveLeft") c.movePhoto(p.key, -1);
                  if (e.nativeEvent.actionName === "moveRight") c.movePhoto(p.key, 1);
                  if (e.nativeEvent.actionName === "delete") c.removePhoto(p.key);
                }}
                style={{ width: 104, gap: 6 }}
              >
                <View>
                  <Image source={{ uri: p.uri }} style={{ width: 104, height: 138, borderRadius: radius.md, backgroundColor: colors.surfaceMuted }} contentFit="cover" />
                  {i === 0 ? (
                    <View style={{ position: "absolute", left: 6, bottom: 6, backgroundColor: "rgba(14,13,12,0.6)", borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 }}>
                      <Text variant="caption" style={{ color: "#fff", fontSize: 10 }}>
                        Cover
                      </Text>
                    </View>
                  ) : null}
                  <PressableScale
                    onPress={() => c.removePhoto(p.key)}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove photo ${i + 1}`}
                    hitSlop={8}
                    style={{ position: "absolute", top: 4, right: 4, width: 26, height: 26, borderRadius: 13, backgroundColor: "rgba(14,13,12,0.6)", alignItems: "center", justifyContent: "center" }}
                  >
                    <Icon name="close" size={14} color="#fff" strokeWidth={2.25} />
                  </PressableScale>
                </View>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <PressableScale onPress={() => c.movePhoto(p.key, -1)} disabled={i === 0} accessibilityRole="button" accessibilityLabel="Move earlier" hitSlop={6} style={{ padding: 4 }}>
                    <Icon name="chevronLeft" size={18} color={colors.labelSecondary} />
                  </PressableScale>
                  <PressableScale onPress={() => c.movePhoto(p.key, 1)} disabled={i === c.photos.length - 1} accessibilityRole="button" accessibilityLabel="Move later" hitSlop={6} style={{ padding: 4 }}>
                    <Icon name="chevronRight" size={18} color={colors.labelSecondary} />
                  </PressableScale>
                </View>
              </View>
            ))}
            {canAdd ? (
              <PressableScale
                onPress={c.pickPhotos}
                accessibilityRole="button"
                accessibilityLabel="Add photos"
                style={{ width: 104, height: 138, borderRadius: radius.md, backgroundColor: colors.surfaceMuted, alignItems: "center", justifyContent: "center", gap: 6 }}
              >
                <Icon name="image" color={colors.labelSecondary} />
                <Text variant="footnote" tone="secondary">
                  {c.photos.length ? "Add more" : "Add photos"}
                </Text>
              </PressableScale>
            ) : null}
          </ScrollView>
          <Text variant="footnote" tone={c.errors.media ? "danger" : "tertiary"} style={{ paddingHorizontal: 16 }}>
            {c.errors.media ?? `${c.photos.length}/${MEDIA_LIMITS.maxImagesPerPost} photos · the first one is the cover. Use your own photos.`}
          </Text>
        </View>

        <View style={{ paddingHorizontal: 16, gap: 24 }}>
          <TextField label="Title" value={c.fields.title} onChangeText={(t) => c.set("title", t)} placeholder="The best quiet café in Legazpi" maxLength={90} error={c.errors.title} />
          <TextField
            label="Caption"
            value={c.fields.caption}
            onChangeText={(t) => c.set("caption", t)}
            multiline
            placeholder="What made it worth it? What should people order or know before going?"
            maxLength={2200}
            error={c.errors.caption}
          />

          <Section title="Category">
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {categories.map((cat) => (
                <Chip key={cat.id} label={cat.name} selected={c.fields.categoryId === cat.id} onPress={() => c.set("categoryId", cat.id)} />
              ))}
            </View>
            {c.errors.categoryId ? (
              <Text variant="footnote" tone="danger">
                {c.errors.categoryId}
              </Text>
            ) : null}
          </Section>

          <Section title="Places" hint="Optional — tag up to 5. Posts don't need a place.">
            {c.fields.places.length ? (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {c.fields.places.map((p) => (
                  <Chip key={p.id} label={`${p.name}  ✕`} accessibilityLabel={`Remove ${p.name}`} selected onPress={() => c.set("places", c.fields.places.filter((x) => x.id !== p.id))} />
                ))}
              </View>
            ) : null}
            {c.fields.places.length < 5 ? (
              <TextField label="Search places" value={placeQuery} onChangeText={setPlaceQuery} placeholder="e.g. Ayala Triangle" autoCorrect={false} />
            ) : null}
            {debounced.length >= 2 ? (
              <View style={{ borderRadius: radius.md, backgroundColor: colors.surfaceMuted }}>
                {(placeResults.data ?? []).map((p) => (
                  <PressableScale
                    key={p.id}
                    onPress={() => {
                      if (!c.fields.places.some((x) => x.id === p.id)) c.set("places", [...c.fields.places, { id: p.id, name: p.name, neighborhood: p.neighborhood }]);
                      setPlaceQuery("");
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Tag ${p.name}`}
                    style={{ minHeight: 48, paddingHorizontal: 14, justifyContent: "center" }}
                  >
                    <Text variant="callout">{p.name}</Text>
                    <Text variant="footnote" tone="tertiary">
                      {[p.category, p.neighborhood].filter(Boolean).join(" · ")}
                      {p.isSample ? " · Sample" : ""}
                    </Text>
                  </PressableScale>
                ))}
                {placeResults.data && placeResults.data.length === 0 ? (
                  <PressableScale onPress={() => router.push("/suggest-place")} accessibilityRole="button" style={{ minHeight: 48, paddingHorizontal: 14, justifyContent: "center" }}>
                    <Text variant="callout" tone="accent">
                      Can't find it? Suggest this place
                    </Text>
                  </PressableScale>
                ) : null}
              </View>
            ) : null}
          </Section>

          <Section title="Tags" hint="Up to 10. Press return to add.">
            {c.fields.tags.length ? (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {c.fields.tags.map((t) => (
                  <Chip key={t} label={`#${t}  ✕`} accessibilityLabel={`Remove tag ${t}`} onPress={() => c.set("tags", c.fields.tags.filter((x) => x !== t))} />
                ))}
              </View>
            ) : null}
            <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8 }}>
              <View style={{ flex: 1 }}>
                <TextField
                  label="Add tags"
                  value={tagInput}
                  onChangeText={setTagInput}
                  onSubmitEditing={addTag}
                  placeholder="coffee, date-idea"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="done"
                  submitBehavior="submit"
                />
              </View>
              <Button title="Add" kind="secondary" onPress={addTag} disabled={!tagInput.trim()} style={{ minHeight: 48 }} accessibilityHint="Adds the typed tags" />
            </View>
          </Section>

          <Section title="Good for" hint="Up to 3">
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {OCCASIONS.map((o) => {
                const on = c.fields.occasions.includes(o.slug);
                return (
                  <Chip
                    key={o.slug}
                    label={o.label}
                    selected={on}
                    onPress={() =>
                      c.set("occasions", on ? c.fields.occasions.filter((x) => x !== o.slug) : c.fields.occasions.length < 3 ? [...c.fields.occasions, o.slug] : c.fields.occasions)
                    }
                  />
                );
              })}
            </View>
          </Section>

          <Section title="Budget per person" hint="Roughly what you spent — optional">
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {BUDGETS.map((b) => (
                <Chip
                  key={b.level}
                  label={`${b.symbol} ${b.label}`}
                  selected={c.fields.budget === b.level}
                  onPress={() => c.set("budget", c.fields.budget === b.level ? undefined : b.level)}
                />
              ))}
            </View>
          </Section>

          <Button title="Preview post" onPress={() => c.validateFields() && setStep("preview")} />
          {Object.keys(c.errors).length && !c.errors._form ? (
            <Text variant="footnote" tone="danger" center>
              Fix the highlighted fields to continue.
            </Text>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
