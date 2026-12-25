import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Switch, View } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { collectionSchema, fieldErrors, toGalaError } from "@gala/core";
import { useAuth } from "@/auth/AuthProvider";
import { api } from "@/lib/supabase";
import { track } from "@/lib/analytics";
import { radius, useTheme } from "@/theme";
import { Button } from "@/ui/Button";
import { Text } from "@/ui/Text";
import { TextField } from "@/ui/TextField";
import { toast } from "@/ui/Toast";

/** Create or edit a collection. With ?postId, the new collection gets that post. */
export default function CollectionForm() {
  const { id, postId } = useLocalSearchParams<{ id?: string; postId?: string }>();
  const { colors } = useTheme();
  const { userId } = useAuth();
  const qc = useQueryClient();
  const existing = useQuery({ queryKey: ["collection", id, userId], queryFn: () => api.collection(id!), enabled: !!id });
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (existing.data) {
      setTitle(existing.data.title);
      setDescription(existing.data.description ?? "");
      setIsPublic(existing.data.isPublic);
    }
  }, [existing.data]);

  async function save() {
    setErrors({});
    const parsed = collectionSchema.safeParse({ title, description, isPublic });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setBusy(true);
    try {
      const input = { title: parsed.data.title, description: parsed.data.description ?? null, isPublic: parsed.data.isPublic };
      if (id) {
        await api.updateCollection(id, input);
      } else {
        const newId = await api.createCollection(input);
        track("collection_created", { is_public: input.isPublic, from_post: Boolean(postId) });
        if (postId) await api.setInCollection(newId, postId, true);
      }
      void qc.invalidateQueries({ queryKey: ["collections"] });
      void qc.invalidateQueries({ queryKey: ["collection"] });
      void qc.invalidateQueries({ queryKey: ["collection-ids"] });
      toast(id ? "Collection updated" : postId ? `Saved to “${input.title}”` : "Collection created");
      router.back();
    } catch (e) {
      setErrors({ _form: toGalaError(e).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen
        options={{
          title: id ? "Edit collection" : "New collection",
          headerLeft: () => <Button title="Cancel" kind="plain" compact onPress={() => router.back()} />,
        }}
      />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 18 }} keyboardShouldPersistTaps="handled">
        <TextField label="Name" value={title} onChangeText={setTitle} placeholder="Date nights in BGC" maxLength={60} autoFocus={!id} error={errors.title} />
        <TextField label="Description (optional)" value={description} onChangeText={setDescription} multiline maxLength={280} error={errors.description} />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: radius.lg, backgroundColor: colors.surfaceMuted }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="callout" weight="600">
              Public
            </Text>
            <Text variant="footnote" tone="secondary">
              {isPublic ? "Anyone with the link can view it." : "Only you can see it."}
            </Text>
          </View>
          <Switch value={isPublic} onValueChange={setIsPublic} accessibilityLabel="Public collection" trackColor={{ true: colors.accent }} />
        </View>
        {errors._form ? (
          <Text variant="footnote" tone="danger">
            {errors._form}
          </Text>
        ) : null}
        <Button title={id ? "Save changes" : postId ? "Create and save post" : "Create collection"} onPress={save} loading={busy} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
