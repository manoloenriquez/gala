import { useState } from "react";
import { ScrollView, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import { REPORT_REASONS, fieldErrors, reportSchema, toGalaError, type ReportReason } from "@gala/core";
import { api } from "@/lib/supabase";
import { useTheme } from "@/theme";
import { Button } from "@/ui/Button";
import { PressableScale } from "@/ui/Pressable";
import { Text } from "@/ui/Text";
import { TextField } from "@/ui/TextField";
import { toast } from "@/ui/Toast";

export default function Report() {
  const { postId } = useLocalSearchParams<{ postId: string }>();
  const { colors } = useTheme();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError(null);
    const parsed = reportSchema.safeParse({ postId, reason, details });
    if (!parsed.success) return setError(fieldErrors(parsed.error).reason ?? "Pick a reason");
    setBusy(true);
    try {
      await api.reportPost({ postId: parsed.data.postId, reason: parsed.data.reason, details: parsed.data.details ?? null });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      toast("Thanks — our team will review this post.");
      router.back();
    } catch (e) {
      setError(toGalaError(e).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ padding: 20, gap: 14 }} keyboardShouldPersistTaps="handled">
      <Text variant="callout" tone="secondary">
        Reports are private. The author won't know who reported their post.
      </Text>
      <View accessibilityRole="radiogroup">
        {REPORT_REASONS.map((r) => {
          const on = reason === r.slug;
          return (
            <PressableScale
              key={r.slug}
              onPress={() => setReason(r.slug)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 50 }}
            >
              <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: on ? 7 : 1.5, borderColor: on ? colors.accent : colors.separatorStrong }} />
              <Text variant="body">{r.label}</Text>
            </PressableScale>
          );
        })}
      </View>
      <TextField label="Anything else? (optional)" value={details} onChangeText={setDetails} multiline maxLength={500} />
      {error ? (
        <Text variant="footnote" tone="danger">
          {error}
        </Text>
      ) : null}
      <Button title="Send report" onPress={submit} loading={busy} disabled={!reason} />
    </ScrollView>
  );
}
