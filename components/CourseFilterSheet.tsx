// CourseFilterSheet.tsx — bottom sheet on the Play tab: which course types to show and how far
// to search. Changes apply straight away.
//
// Motion: the dark backdrop fades (it doesn't slide), the sheet springs up. Drag the sheet:
// pulling up stretches with growing resistance and springs back; pulling down follows the
// finger a little slower than 1:1 and closes once pulled far or flicked.
import { useEffect } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
} from "react-native-gesture-handler";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { ACCESS_LABEL, RADIUS_OPTIONS_KM, type CourseAccess } from "@/services/courses";
import { useTheme } from "../theme";
import Button from "./Button";
import Chip from "./Chip";

export const ALL_ACCESS: CourseAccess[] = ["public", "semi_private", "private", "unknown"];

/** Far enough down to be off screen before the sheet has been measured */
const OFF_SCREEN = 1000;
/** Most the sheet can be stretched upwards, in points */
const MAX_STRETCH = 48;
/** Extra sheet below the screen edge, so stretching up never shows a gap */
const OVERSCROLL = MAX_STRETCH + 24;
/** Downward drag moves the sheet this much per point of finger travel */
const DOWN_RESISTANCE = 0.85;
const SPRING = { damping: 24, stiffness: 260, mass: 0.9 };

type Props = {
  visible: boolean;
  onClose: () => void;
  /** Course types to show; all four means no filter */
  access: CourseAccess[];
  onChangeAccess: (access: CourseAccess[]) => void;
  radiusKm: number;
  onChangeRadius: (km: number) => void;
  onReset: () => void;
};

export default function CourseFilterSheet({
  visible,
  onClose,
  access,
  onChangeAccess,
  radiusKm,
  onChangeRadius,
  onReset,
}: Props) {
  const { colors, type, radius, screenPadding, space } = useTheme();
  const insets = useSafeAreaInsets();

  const translateY = useSharedValue(OFF_SCREEN);
  const sheetHeight = useSharedValue(400);

  // Spring up whenever the sheet is shown
  useEffect(() => {
    if (visible) translateY.set(withSpring(0, SPRING));
  }, [visible, translateY]);

  /** Slide down, then tell the parent. Every way of closing goes through here. */
  function close() {
    translateY.set(
      withTiming(
        sheetHeight.get(),
        { duration: 220, easing: Easing.in(Easing.cubic) },
        (finished) => {
          if (finished) scheduleOnRN(onClose);
        },
      ),
    );
  }

  const pan = usePanGesture({
    activeOffsetY: [-8, 8], // small movements still count as taps on the chips
    onUpdate: (e) => {
      "worklet";
      const dy = e.translationY;
      // Up: rubber band that approaches MAX_STRETCH but never reaches it
      translateY.set(
        dy < 0 ? -(MAX_STRETCH * -dy) / (-dy + MAX_STRETCH * 2) : dy * DOWN_RESISTANCE,
      );
    },
    onDeactivate: (e) => {
      "worklet";
      const shouldClose =
        translateY.get() > sheetHeight.get() * 0.3 || (e.velocityY > 900 && translateY.get() > 0);
      if (shouldClose) {
        translateY.set(
          withTiming(
            sheetHeight.get(),
            { duration: 200, easing: Easing.out(Easing.cubic) },
            (finished) => {
              if (finished) scheduleOnRN(onClose);
            },
          ),
        );
      } else {
        translateY.set(withSpring(0, { ...SPRING, velocity: e.velocityY }));
      }
    },
  });

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.get() }],
  }));

  // The backdrop fades with the sheet's position instead of sliding with it
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateY.get(), [0, sheetHeight.get()], [1, 0], "clamp"),
  }));

  // Keep at least one type on, so the list can't be emptied by accident
  function toggle(a: CourseAccess) {
    const next = access.includes(a) ? access.filter((x) => x !== a) : [...access, a];
    if (next.length > 0) onChangeAccess(ALL_ACCESS.filter((x) => next.includes(x)));
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={close}
    >
      {/* Modals open a new native window, so gestures need their own root here */}
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Animated.View
          style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.4)" }, backdropStyle]}
        >
          <Pressable
            onPress={close}
            accessibilityRole="button"
            accessibilityLabel="Close filters"
            style={{ flex: 1 }}
          />
        </Animated.View>

        <GestureDetector gesture={pan}>
          <Animated.View
            onLayout={(e) => sheetHeight.set(e.nativeEvent.layout.height - OVERSCROLL)}
            style={[
              {
                position: "absolute",
                left: 0,
                right: 0,
                bottom: -OVERSCROLL,
                gap: space(2),
                padding: screenPadding,
                paddingTop: space(1.5),
                paddingBottom: Math.max(insets.bottom, space(1)) + space(2) + OVERSCROLL,
                borderTopLeftRadius: radius.xl,
                borderTopRightRadius: radius.xl,
                backgroundColor: colors.surfaceRaised,
              },
              sheetStyle,
            ]}
          >
            {/* Drag handle */}
            <View
              accessibilityElementsHidden
              importantForAccessibility="no"
              style={{ alignItems: "center", paddingVertical: space(0.5) }}
            >
              <View
                style={{
                  width: 40,
                  height: 5,
                  borderRadius: radius.pill,
                  backgroundColor: colors.border,
                }}
              />
            </View>

            <Text style={[type.heading, { color: colors.text, fontSize: 22 }]}>Filters</Text>

            <Text style={[type.overline, { color: colors.muted }]}>Course type</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space(1) }}>
              {ALL_ACCESS.map((a) => (
                <Chip
                  key={a}
                  label={ACCESS_LABEL[a]}
                  selected={access.includes(a)}
                  icon={access.includes(a) ? "checkmark" : undefined}
                  onPress={() => toggle(a)}
                />
              ))}
            </View>

            <Text style={[type.overline, { color: colors.muted, marginTop: space(1) }]}>
              Search distance
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space(1) }}>
              {RADIUS_OPTIONS_KM.map((km) => (
                <Chip
                  key={km}
                  label={`${km} km`}
                  selected={radiusKm === km}
                  onPress={() => onChangeRadius(km)}
                />
              ))}
            </View>
            <Text style={[type.caption, { color: colors.muted }]}>
              Shows up to 60 of the closest courses.
            </Text>

            <View style={{ flexDirection: "row", gap: space(1.5), marginTop: space(1) }}>
              <Button label="Reset" variant="secondary" onPress={onReset} style={{ flex: 1 }} />
              <Button label="Done" onPress={close} style={{ flex: 1 }} />
            </View>
          </Animated.View>
        </GestureDetector>
      </GestureHandlerRootView>
    </Modal>
  );
}
