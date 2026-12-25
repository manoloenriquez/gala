import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { router, Stack } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as Crypto from "expo-crypto";
import { useQueryClient } from "@tanstack/react-query";
import { avatarPath, fieldErrors, profileUpdateSchema, toGalaError } from "@gala/core";
import { useAuth } from "@/auth/AuthProvider";
import { base64ToArrayBuffer } from "@/lib/base64";
import { api, supabase } from "@/lib/supabase";
import { useTheme } from "@/theme";
import { Avatar } from "@/ui/Avatar";
import { Button } from "@/ui/Button";
import { PressableScale } from "@/ui/Pressable";
import { Text } from "@/ui/Text";
import { TextField } from "@/ui/TextField";
import { toast } from "@/ui/Toast";

export default function EditProfile() {
  const { colors } = useTheme();
  const { profile, userId, refreshProfile } = useAuth();
  const qc = useQueryClient();
  const [username, setUsername] = useState(profile?.username ?? "");
  const [displayName, setDisplayName] = useState(profile?.displayName ?? "");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [avatar, setAvatar] = useState<{ uri: string; path: string | null } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function pickAvatar() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 1 });
    if (res.canceled || !res.assets[0]) return;
    setAvatar({ uri: res.assets[0].uri, path: null });
  }

  async function save() {
    setErrors({});
    const parsed = profileUpdateSchema.safeParse({ username, displayName, bio });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setBusy(true);
    try {
      let nextAvatar: string | undefined;
      if (avatar && userId) {
        const img = await ImageManipulator.manipulate(avatar.uri).resize({ width: 512 }).renderAsync();
        const out = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.85, base64: true });
        const path = avatarPath(userId, Crypto.randomUUID());
        await api.uploadAvatar(path, base64ToArrayBuffer(out.base64!));
        nextAvatar = path;
      }
      await api.updateProfile({ username: parsed.data.username, displayName: parsed.data.displayName, bio: parsed.data.bio ?? null, avatarPath: nextAvatar });
      // Clean up the previous avatar file (best effort).
      if (nextAvatar && profile?.avatarPath) void supabase.storage.from("avatars").remove([profile.avatarPath]);
      refreshProfile();
      void qc.invalidateQueries({ queryKey: ["profile"] });
      toast("Profile updated");
      router.back();
    } catch (e) {
      setErrors({ _form: toGalaError(e).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen options={{ headerLeft: () => <Button title="Cancel" kind="plain" compact onPress={() => router.back()} /> }} />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 18 }} keyboardShouldPersistTaps="handled">
        <PressableScale onPress={pickAvatar} accessibilityRole="button" accessibilityLabel="Change profile photo" style={{ alignItems: "center", gap: 8 }}>
          <Avatar name={displayName || "?"} url={avatar?.uri ?? profile?.avatarUrl ?? null} size={88} />
          <Text variant="subhead" tone="accent" weight="600">
            Change photo
          </Text>
        </PressableScale>
        <TextField label="Display name" value={displayName} onChangeText={setDisplayName} maxLength={40} error={errors.displayName} />
        <TextField
          label="Username"
          value={username}
          onChangeText={(t) => setUsername(t.toLowerCase())}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={24}
          hint="3–24 letters, numbers or underscores. Your profile link changes with it."
          error={errors.username}
        />
        <TextField label="Bio" value={bio} onChangeText={setBio} multiline maxLength={160} hint={`${bio.length}/160`} error={errors.bio} />
        {errors._form ? (
          <Text variant="footnote" tone="danger">
            {errors._form}
          </Text>
        ) : null}
        <View style={{ paddingTop: 4 }}>
          <Button title="Save" onPress={save} loading={busy} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
