import Svg, { Path } from "react-native-svg";
import { icons, type IconName } from "@gala/brand";
import { useTheme } from "@/theme";

export function Icon({ name, size = 24, color, strokeWidth = 1.75 }: { name: IconName; size?: number; color?: string; strokeWidth?: number }) {
  const { colors } = useTheme();
  const def = icons[name] as { paths: string[]; fill?: boolean };
  const c = color ?? colors.label;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false} pointerEvents="none">
      {def.paths.map((d, i) => (
        <Path
          key={i}
          d={d}
          fill={def.fill ? c : "none"}
          stroke={c}
          strokeWidth={name === "more" || name === "grip" ? 2.75 : strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}
