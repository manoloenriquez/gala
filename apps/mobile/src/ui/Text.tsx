import { Text as RNText, type TextProps } from "react-native";
import { fonts, type as scale } from "@gala/brand";
import { useTheme, type Palette } from "@/theme";

type Variant = keyof typeof scale;
type Tone = "primary" | "secondary" | "tertiary" | "accent" | "danger" | "onAccent" | "inverse";

export interface GTextProps extends TextProps {
  variant?: Variant;
  tone?: Tone;
  weight?: "400" | "500" | "600" | "700";
  italic?: boolean;
  center?: boolean;
}

const toneColor = (c: Palette, tone: Tone) =>
  ({
    primary: c.label,
    secondary: c.labelSecondary,
    tertiary: c.labelTertiary,
    accent: c.accent,
    danger: c.danger,
    onAccent: c.onAccent,
    inverse: "#FFFFFF",
  })[tone];

/** Typography primitive mapped to the shared type scale. Dynamic Type stays enabled. */
export function Text({ variant = "body", tone = "primary", weight, italic, center, style, ...rest }: GTextProps) {
  const { colors } = useTheme();
  const t = scale[variant];
  const serif = t.family === "serif";
  return (
    <RNText
      {...rest}
      style={[
        {
          color: toneColor(colors, tone),
          fontSize: t.size,
          lineHeight: t.line,
          letterSpacing: t.tracking,
          fontWeight: serif ? undefined : (weight ?? (t.weight as "400")),
          fontFamily: serif ? (italic ? fonts.serifItalic : fonts.serif) : undefined,
          fontStyle: !serif && italic ? "italic" : undefined,
          textAlign: center ? "center" : undefined,
        },
        style,
      ]}
    />
  );
}
