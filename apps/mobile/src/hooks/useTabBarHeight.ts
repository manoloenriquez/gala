import { useContext } from "react";
import { BottomTabBarHeightContext } from "expo-router/js-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Tab bar height when inside tabs (content scrolls under the translucent bar), else the safe-area inset. */
export function useBottomTabBarHeightSafe() {
  const h = useContext(BottomTabBarHeightContext);
  const insets = useSafeAreaInsets();
  return h ?? insets.bottom;
}
