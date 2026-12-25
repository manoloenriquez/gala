import { useState } from "react";
import { Alert, ScrollView, View } from "react-native";
import { router } from "expo-router";
import Constants from "expo-constants";
import { useAuth } from "@/auth/AuthProvider";
import { resetSavedOverrides } from "@/hooks/useSaved";
import { api } from "@/lib/supabase";
import { radius, useTheme } from "@/theme";
import { Icon } from "@/ui/Icon";
import { PressableScale } from "@/ui/Pressable";
import { Text } from "@/ui/Text";
import { toast } from "@/ui/Toast";
import type { IconName } from "@gala/brand";

function Row({ icon, label, onPress, destructive, detail }: { icon: IconName; label: string; onPress?: () => void; destructive?: boolean; detail?: string }) {
  const { colors } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : "text"}
      style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52, paddingHorizontal: 14 }}
    >
      <Icon name={icon} size={20} color={destructive ? colors.danger : colors.labelSecondary} />
      <View style={{ flex: 1 }}>
        <Text variant="body" tone={destructive ? "danger" : "primary"}>
          {label}
        </Text>
        {detail ? (
          <Text variant="footnote" tone="tertiary">
            {detail}
          </Text>
        ) : null}
      </View>
      {onPress && !destructive ? <Icon name="chevronRight" size={16} color={colors.labelTertiary} /> : null}
    </PressableScale>
  );
}

export default function Settings() {
  const { colors } = useTheme();
  const { session, signOut, isModerator, suspended } = useAuth();
  const [deleting, setDeleting] = useState(false);

  function confirmDelete() {
    Alert.alert(
      "Delete your account?",
      "This permanently deletes your profile, posts, photos, saves and collections. It can't be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete account",
          style: "destructive",
          onPress: async () => {
            setDeleting(true);
            try {
              await api.deleteAccount();
              await signOut();
              resetSavedOverrides();
              toast("Your account was deleted.");
              router.replace("/");
            } catch (e) {
              toast((e as Error).message);
            } finally {
              setDeleting(false);
            }
          },
        },
      ],
    );
  }

  const group = { borderRadius: radius.lg, backgroundColor: colors.surfaceMuted, overflow: "hidden" as const };
  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ padding: 20, gap: 24 }}>
      <View style={group}>
        <Row icon="profile" label="Signed in" detail={session?.user.email ?? undefined} />
        <Row icon="edit" label="Edit profile" onPress={() => router.push("/edit-profile")} />
        <Row icon="pin" label="Suggest a place" detail="Know somewhere we should list?" onPress={() => router.push("/suggest-place")} />
      </View>
      {suspended ? (
        <Text variant="footnote" tone="danger" style={{ paddingHorizontal: 4 }}>
          Your account is suspended from posting and saving. Contact support if you think this is a mistake.
        </Text>
      ) : null}
      {isModerator ? (
        <Text variant="footnote" tone="tertiary" style={{ paddingHorizontal: 4 }}>
          You're a moderator. The moderation queue is on the Gala website (/admin).
        </Text>
      ) : null}
      <View style={group}>
        <Row
          icon="close"
          label="Sign out"
          onPress={async () => {
            await signOut();
            resetSavedOverrides();
            router.replace("/");
          }}
        />
      </View>
      <View style={group}>
        <Row icon="trash" label={deleting ? "Deleting…" : "Delete account"} destructive onPress={deleting ? undefined : confirmDelete} />
      </View>
      <Text variant="footnote" tone="tertiary" center>
        Gala {Constants.expoConfig?.version ?? ""} · Demo content is labelled “Sample”.
      </Text>
    </ScrollView>
  );
}
