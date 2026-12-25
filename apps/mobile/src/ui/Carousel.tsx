import { useState } from "react";
import { FlatList, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { useReducedMotion } from "react-native-reanimated";
import type { MediaImage } from "@gala/core";
import { useTheme } from "@/theme";

/** Full-bleed paging carousel. Height follows the first photo, clamped between 4:5 and 4:3. */
export function Carousel({ images, labels }: { images: MediaImage[]; labels?: (string | null)[] }) {
  const { width } = useWindowDimensions();
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const first = images[0];
  const ratio = first ? Math.min(Math.max(first.width / first.height, 0.8), 4 / 3) : 0.8;
  const height = Math.round(width / ratio);
  return (
    <View>
      <FlatList
        data={images}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(m, i) => `${m.url}-${i}`}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item, index: i }) => (
          <Image
            source={{ uri: item.url }}
            style={{ width, height, backgroundColor: item.color ?? colors.surfaceMuted }}
            contentFit="cover"
            transition={reduced ? 0 : 200}
            accessibilityLabel={labels?.[i] ?? `Photo ${i + 1} of ${images.length}`}
            accessible
          />
        )}
      />
      {images.length > 1 ? (
        <View
          style={{ flexDirection: "row", justifyContent: "center", gap: 6, paddingTop: 12 }}
          accessible
          accessibilityLabel={`Photo ${index + 1} of ${images.length}`}
        >
          {images.map((_, i) => (
            <View key={i} style={{ width: i === index ? 16 : 6, height: 6, borderRadius: 3, backgroundColor: i === index ? colors.label : colors.separatorStrong }} />
          ))}
        </View>
      ) : null}
    </View>
  );
}
