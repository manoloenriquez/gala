import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from "react-native-reanimated";
import { motion } from "@gala/brand";

const APressable = Animated.createAnimatedComponent(Pressable);

// Apple-style response 0.35s / damping 1.0 → stiffness = (2π/response)², damping = 4π·ζ/response (mass 1).
const SPRING = {
  stiffness: Math.pow((2 * Math.PI) / motion.spring.response, 2),
  damping: (4 * Math.PI * motion.spring.damping) / motion.spring.response,
  mass: 1,
};

/** Pressable with instant press-down feedback (scale 0.97) on a critically damped spring. */
export function PressableScale({ style, children, disabled, ...rest }: PressableProps & { style?: StyleProp<ViewStyle> }) {
  const scale = useSharedValue(1);
  const reduced = useReducedMotion();
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }], opacity: disabled ? 0.45 : 1 }));
  return (
    <APressable
      {...rest}
      disabled={disabled}
      onPressIn={(e) => {
        if (!reduced) scale.value = withSpring(motion.pressScale, SPRING);
        rest.onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.value = withSpring(1, SPRING);
        rest.onPressOut?.(e);
      }}
      style={[animated, style]}
    >
      {children}
    </APressable>
  );
}
