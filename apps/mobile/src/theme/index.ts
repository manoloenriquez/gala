import { useColorScheme } from "react-native";
import { palette, type ColorScheme } from "@gala/brand";

export type Palette = (typeof palette)[ColorScheme];

export function useTheme() {
  const scheme: ColorScheme = useColorScheme() === "dark" ? "dark" : "light";
  return { scheme, colors: palette[scheme] as Palette, isDark: scheme === "dark" };
}

export { space, radius, type, fonts, motion } from "@gala/brand";
