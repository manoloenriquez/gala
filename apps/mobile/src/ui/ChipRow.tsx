import { ScrollView } from "react-native";
import { Chip } from "./Chip";

export function ChipRow<T extends string | number>({
  options,
  value,
  onChange,
  allLabel,
  label,
}: {
  options: { value: T; label: string }[];
  value: T | undefined;
  onChange: (v: T | undefined) => void;
  allLabel?: string;
  label: string;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}
      accessibilityLabel={label}
      style={{ flexGrow: 0 }}
    >
      {allLabel ? <Chip label={allLabel} selected={value === undefined} onPress={() => onChange(undefined)} /> : null}
      {options.map((o) => (
        <Chip key={String(o.value)} label={o.label} selected={value === o.value} onPress={() => onChange(value === o.value ? undefined : o.value)} />
      ))}
    </ScrollView>
  );
}
