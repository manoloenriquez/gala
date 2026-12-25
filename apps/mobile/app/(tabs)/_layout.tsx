import { Platform, StyleSheet, View } from "react-native";
import { BlurView } from "expo-blur";
import { router } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import type { IconName } from "@gala/brand";
import { useAuth } from "@/auth/AuthProvider";
import { useTheme } from "@/theme";
import { Icon } from "@/ui/Icon";

const TABS: { name: string; title: string; icon: IconName; activeIcon?: IconName }[] = [
  { name: "index", title: "Discover", icon: "discover" },
  { name: "search", title: "Search", icon: "search" },
  { name: "create", title: "Post", icon: "create" },
  { name: "saved", title: "Saved", icon: "bookmark", activeIcon: "bookmarkFill" },
  { name: "profile", title: "Profile", icon: "profile" },
];

export default function TabsLayout() {
  const { colors, isDark } = useTheme();
  const { requireAuth } = useAuth();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.label,
        tabBarInactiveTintColor: colors.labelTertiary,
        tabBarLabelStyle: { fontSize: 10, fontWeight: "600", letterSpacing: 0.1 },
        // Translucent material: content scrolls underneath the bar.
        tabBarStyle: {
          position: "absolute",
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: colors.separator,
          backgroundColor: Platform.OS === "ios" ? "transparent" : colors.background,
          elevation: 0,
        },
        tabBarBackground: () =>
          Platform.OS === "ios" ? (
            <BlurView tint={isDark ? "systemChromeMaterialDark" : "systemChromeMaterialLight"} intensity={90} style={StyleSheet.absoluteFill} />
          ) : (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]} />
          ),
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarAccessibilityLabel: t.name === "create" ? "Create a post" : t.title,
            tabBarIcon: ({ color, focused }) => <Icon name={focused && t.activeIcon ? t.activeIcon : t.icon} color={color as string} size={24} />,
          }}
          listeners={
            t.name === "create"
              ? {
                  tabPress: (e) => {
                    // Creating is a modal task, not a destination.
                    e.preventDefault();
                    if (requireAuth("post")) router.push("/compose");
                  },
                }
              : undefined
          }
        />
      ))}
    </Tabs>
  );
}
