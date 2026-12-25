import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { useFonts, InstrumentSerif_400Regular, InstrumentSerif_400Regular_Italic } from "@expo-google-fonts/instrument-serif";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fonts } from "@gala/brand";
import { AuthProvider } from "@/auth/AuthProvider";
import { useTheme } from "@/theme";
import { ToastHost } from "@/ui/Toast";

void SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

export default function RootLayout() {
  const [loaded, fontError] = useFonts({
    [fonts.serif]: InstrumentSerif_400Regular,
    [fonts.serifItalic]: InstrumentSerif_400Regular_Italic,
  });
  const { colors, isDark } = useTheme();

  useEffect(() => {
    if (loaded || fontError) void SplashScreen.hideAsync();
  }, [loaded, fontError]);
  if (!loaded && !fontError) return null;

  const base = isDark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: { ...base.colors, background: colors.background, card: colors.background, text: colors.label, primary: colors.accent, border: colors.separator },
  };

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider value={navTheme}>
          <AuthProvider>
            <StatusBar style={isDark ? "light" : "dark"} />
            <Stack
              screenOptions={{
                headerShadowVisible: false,
                headerBackButtonDisplayMode: "minimal",
                headerTintColor: colors.label,
                headerStyle: { backgroundColor: colors.background },
                contentStyle: { backgroundColor: colors.background },
              }}
            >
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="p/[id]" options={{ headerShown: false }} />
              <Stack.Screen name="place/[slug]" options={{ headerShown: false }} />
              <Stack.Screen name="u/[username]" options={{ title: "" }} />
              <Stack.Screen name="c/[id]" options={{ title: "" }} />
              <Stack.Screen name="compose" options={{ presentation: "fullScreenModal", headerShown: false }} />
              <Stack.Screen name="auth" options={{ presentation: "modal", headerShown: false }} />
              <Stack.Screen name="edit-profile" options={{ presentation: "modal", title: "Edit profile" }} />
              <Stack.Screen name="collection-form" options={{ presentation: "modal", title: "Collection" }} />
              <Stack.Screen
                name="save-to"
                options={{ presentation: "formSheet", title: "Save to", sheetAllowedDetents: [0.5, 0.9], sheetGrabberVisible: true, sheetCornerRadius: 24 }}
              />
              <Stack.Screen
                name="report"
                options={{ presentation: "formSheet", title: "Report", sheetAllowedDetents: [0.75, 1], sheetGrabberVisible: true, sheetCornerRadius: 24 }}
              />
              <Stack.Screen name="settings" options={{ title: "Settings" }} />
              <Stack.Screen name="suggest-place" options={{ presentation: "modal", title: "Suggest a place" }} />
            </Stack>
            <ToastHost />
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
