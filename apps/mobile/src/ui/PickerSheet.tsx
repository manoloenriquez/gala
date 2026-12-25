import { Modal, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { radius, useTheme } from "@/theme";
import { Icon } from "./Icon";
import { PressableScale } from "./Pressable";
import { Text } from "./Text";

/** Bottom sheet list picker (works the same on iOS and Android). Dismiss by tapping outside. */
export function PickerSheet<T extends string>({
  visible,
  title,
  options,
  value,
  onSelect,
  onClose,
}: {
  visible: boolean;
  title: string;
  options: { value: T | undefined; label: string; detail?: string }[];
  value: T | undefined;
  onSelect: (v: T | undefined) => void;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={{ flex: 1, backgroundColor: colors.scrim }} onPress={onClose} accessibilityLabel="Close" accessibilityRole="button" />
      <View style={{ backgroundColor: colors.surface, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, paddingBottom: insets.bottom + 8, maxHeight: "70%" }}>
        <View style={{ alignItems: "center", paddingTop: 8 }}>
          <View style={{ width: 36, height: 5, borderRadius: 3, backgroundColor: colors.separatorStrong }} />
        </View>
        <Text variant="title3" style={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 8 }} accessibilityRole="header">
          {title}
        </Text>
        <ScrollView>
          {options.map((o) => {
            const selected = o.value === value;
            return (
              <PressableScale
                key={o.value ?? "__all"}
                onPress={() => {
                  onSelect(o.value);
                  onClose();
                }}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={{ minHeight: 52, paddingHorizontal: 20, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
              >
                <View>
                  <Text variant="body" weight={selected ? "600" : "400"}>
                    {o.label}
                  </Text>
                  {o.detail ? (
                    <Text variant="footnote" tone="tertiary">
                      {o.detail}
                    </Text>
                  ) : null}
                </View>
                {selected ? <Icon name="check" color={colors.accent} size={20} /> : null}
              </PressableScale>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );
}
