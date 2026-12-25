import { View } from "react-native";
import { Image } from "expo-image";
import { avatarTint, initials } from "@gala/core";
import { Text } from "./Text";

export function Avatar({ name, url, size = 28 }: { name: string; url: string | null; size?: number }) {
  if (url) {
    return <Image source={{ uri: url }} style={{ width: size, height: size, borderRadius: size / 2 }} accessible={false} />;
  }
  return (
    <View
      accessible={false}
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: avatarTint(name), alignItems: "center", justifyContent: "center" }}
    >
      <Text variant="caption" weight="600" style={{ color: "#1C1A17", fontSize: Math.max(10, size * 0.38), lineHeight: size * 0.5 }} maxFontSizeMultiplier={1}>
        {initials(name)}
      </Text>
    </View>
  );
}
