import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { fieldErrors, signInSchema, signUpSchema, toGalaError } from "@gala/core";
import type { IconName } from "@gala/brand";
import { supabase } from "@/lib/supabase";
import { track } from "@/lib/analytics";
import { useTheme } from "@/theme";
import { Button, IconButton } from "@/ui/Button";
import { Icon } from "@/ui/Icon";
import { Segmented } from "@/ui/Segmented";
import { Text } from "@/ui/Text";
import { TextField } from "@/ui/TextField";

const BENEFITS: { icon: IconName; text: string }[] = [
  { icon: "bookmark", text: "Save posts and places for later" },
  { icon: "collections", text: "Build collections — keep them private or share them" },
  { icon: "create", text: "Post your own finds for others to discover" },
];

const HEADLINES: Record<string, string> = {
  save: "Sign in to save this",
  post: "Sign in to share a find",
  report: "Sign in to report a post",
};

export default function Auth() {
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function submit() {
    setErrors({});
    const parsed =
      mode === "signin" ? signInSchema.safeParse({ email, password }) : signUpSchema.safeParse({ email, password, displayName: name });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: parsed.data.email, password: parsed.data.password });
        if (error) throw error.message.toLowerCase().includes("invalid") ? new Error("That email and password don't match.") : error;
      } else {
        const d = parsed.data as { email: string; password: string; displayName: string };
        const { data, error } = await supabase.auth.signUp({ email: d.email, password: d.password, options: { data: { display_name: d.displayName } } });
        if (error) throw error;
        track("signup_completed");
        if (!data.session) {
          setErrors({ _form: "Check your email to confirm your account, then sign in." });
          setMode("signin");
          return;
        }
      }
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch (e) {
      setErrors({ _form: e instanceof Error && !("code" in e) ? e.message : toGalaError(e).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 16, paddingBottom: insets.bottom + 24, gap: 22 }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: "flex-end", marginRight: -10 }}>
          <IconButton name="close" label="Close" onPress={() => router.back()} />
        </View>
        <View style={{ gap: 8 }}>
          <Text variant="display" italic>
            gala
          </Text>
          <Text variant="title2" accessibilityRole="header">
            {(reason && HEADLINES[reason]) ?? "Places worth trying, from real people."}
          </Text>
        </View>
        <View style={{ gap: 12 }}>
          {BENEFITS.map((b) => (
            <View key={b.icon} style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
              <Icon name={b.icon} size={20} color={colors.accent} />
              <Text variant="callout" tone="secondary" style={{ flex: 1 }}>
                {b.text}
              </Text>
            </View>
          ))}
        </View>
        <Segmented
          value={mode}
          onChange={(m) => {
            setMode(m);
            setErrors({});
          }}
          options={[
            { value: "signin", label: "Sign in" },
            { value: "signup", label: "Create account" },
          ]}
        />
        <View style={{ gap: 14 }}>
          {mode === "signup" ? (
            <TextField label="Your name" value={name} onChangeText={setName} autoComplete="name" textContentType="name" error={errors.displayName} />
          ) : null}
          <TextField
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            error={errors.email}
          />
          <TextField
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            textContentType={mode === "signin" ? "password" : "newPassword"}
            hint={mode === "signup" ? "At least 8 characters" : undefined}
            error={errors.password}
            onSubmitEditing={submit}
            returnKeyType="go"
          />
          {errors._form ? (
            <Text variant="footnote" tone="danger" accessibilityLiveRegion="assertive">
              {errors._form}
            </Text>
          ) : null}
          <Button title={mode === "signin" ? "Sign in" : "Create account"} onPress={submit} loading={busy} />
        </View>
        <Text variant="footnote" tone="tertiary" center>
          No account needed to browse. We never post on your behalf.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
