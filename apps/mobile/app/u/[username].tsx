import { View } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { paths } from "@gala/core";
import { useAuth } from "@/auth/AuthProvider";
import { api } from "@/lib/supabase";
import { shareLink } from "@/lib/share";
import { useTheme } from "@/theme";
import { IconButton } from "@/ui/Button";
import { ProfileView } from "@/ui/ProfileView";
import { FeedSkeleton } from "@/ui/Skeleton";
import { EmptyState, ErrorState } from "@/ui/States";

export default function PublicProfile() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const { colors } = useTheme();
  const { userId } = useAuth();
  const q = useQuery({ queryKey: ["profile", username], queryFn: () => api.profileByUsername(username) });
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen
        options={{
          title: q.data ? `@${q.data.username}` : "",
          headerRight: () =>
            q.data ? <IconButton name="share" label="Share profile" onPress={() => void shareLink(paths.profile(q.data!.username), q.data!.displayName)} /> : null,
        }}
      />
      {q.isPending ? (
        <View style={{ paddingTop: 24 }}>
          <FeedSkeleton />
        </View>
      ) : q.error ? (
        <ErrorState onRetry={() => void q.refetch()} />
      ) : !q.data ? (
        <EmptyState icon="profile" title="Profile not found" />
      ) : (
        <ProfileView profile={q.data} isMe={q.data.id === userId} />
      )}
    </View>
  );
}
