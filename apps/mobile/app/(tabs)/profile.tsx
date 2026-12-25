import { View } from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/auth/AuthProvider";
import { useTheme } from "@/theme";
import { Button, IconButton } from "@/ui/Button";
import { ProfileView } from "@/ui/ProfileView";
import { SignedOut } from "@/ui/SignedOut";
import { FeedSkeleton } from "@/ui/Skeleton";

export default function MyProfile() {
  const { colors } = useTheme();
  const { userId, profile, ready } = useAuth();
  if (!ready) return null;
  if (!userId) {
    return <SignedOut icon="profile" title="Your profile" message="Sign in to share your own finds and keep your collections in one place." reason="profile" />;
  }
  if (!profile) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: 120 }}>
        <FeedSkeleton />
      </View>
    );
  }
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ProfileView
        profile={profile}
        isMe
        topInset
        actions={
          <>
            <Button title="Edit profile" kind="secondary" compact onPress={() => router.push("/edit-profile")} />
            <IconButton name="settings" label="Settings" onPress={() => router.push("/settings")} />
          </>
        }
      />
    </View>
  );
}
