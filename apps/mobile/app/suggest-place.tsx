import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { router, Stack } from "expo-router";
import { fieldErrors, placeSuggestionSchema, toGalaError } from "@gala/core";
import { useReference } from "@/hooks/useReference";
import { api } from "@/lib/supabase";
import { useTheme } from "@/theme";
import { Button } from "@/ui/Button";
import { ChipRow } from "@/ui/ChipRow";
import { Text } from "@/ui/Text";
import { TextField } from "@/ui/TextField";
import { toast } from "@/ui/Toast";

export default function SuggestPlace() {
  const { colors } = useTheme();
  const { categories, neighborhoods } = useReference();
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [categoryId, setCategoryId] = useState<number | undefined>();
  const [neighborhoodId, setNeighborhoodId] = useState<number | undefined>();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function submit() {
    setErrors({});
    const parsed = placeSuggestionSchema.safeParse({ name, address, notes, categoryId: categoryId ?? null, neighborhoodId: neighborhoodId ?? null });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setBusy(true);
    try {
      await api.suggestPlace({
        name: parsed.data.name,
        address: parsed.data.address ?? null,
        notes: parsed.data.notes ?? null,
        categoryId: parsed.data.categoryId ?? null,
        neighborhoodId: parsed.data.neighborhoodId ?? null,
      });
      toast("Thanks! We'll review your suggestion.");
      router.back();
    } catch (e) {
      setErrors({ _form: toGalaError(e).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen options={{ title: "Suggest a place", presentation: "modal", headerLeft: () => <Button title="Cancel" kind="plain" compact onPress={() => router.back()} /> }} />
      <ScrollView contentContainerStyle={{ paddingVertical: 20, gap: 18 }} keyboardShouldPersistTaps="handled">
        <View style={{ paddingHorizontal: 20, gap: 18 }}>
          <TextField label="Place name" value={name} onChangeText={setName} error={errors.name} />
          <TextField label="Address (optional)" value={address} onChangeText={setAddress} error={errors.address} />
        </View>
        <Text variant="subhead" tone="secondary" style={{ paddingHorizontal: 20 }}>
          Category
        </Text>
        <ChipRow label="Category" options={categories.map((c) => ({ value: c.id, label: c.name }))} value={categoryId} onChange={setCategoryId} />
        <Text variant="subhead" tone="secondary" style={{ paddingHorizontal: 20 }}>
          Area
        </Text>
        <ChipRow label="Area" options={neighborhoods.map((n) => ({ value: n.id, label: n.name }))} value={neighborhoodId} onChange={setNeighborhoodId} />
        <View style={{ paddingHorizontal: 20, gap: 18 }}>
          <TextField label="Why it's worth listing (optional)" value={notes} onChangeText={setNotes} multiline maxLength={500} />
          {errors._form ? (
            <Text variant="footnote" tone="danger">
              {errors._form}
            </Text>
          ) : null}
          <Button title="Send suggestion" onPress={submit} loading={busy} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
