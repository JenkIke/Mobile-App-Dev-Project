// ConfirmDialog.tsx — a question with a few choices, styled like the app (the system Alert is a
// plain white box). Tapping outside or the back button picks nothing and closes it.
import { Modal, Pressable, Text, View } from "react-native";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";
import { useTheme } from "../theme";
import Button from "./Button";

export type DialogAction = {
  label: string;
  onPress: () => void;
  /** primary: the main choice; danger: throws something away; secondary (default): the rest */
  variant?: "primary" | "secondary" | "danger";
};

export type DialogSpec = {
  title: string;
  message: string;
  actions: DialogAction[];
};

type Props = {
  dialog: DialogSpec | null;
  onClose: () => void;
};

export default function ConfirmDialog({ dialog, onClose }: Props) {
  const { colors, type, radius, shadow, space } = useTheme();

  return (
    <Modal
      visible={!!dialog}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      {dialog && (
        <Animated.View
          entering={FadeIn.duration(150)}
          style={{
            flex: 1,
            justifyContent: "center",
            padding: space(3),
            backgroundColor: "rgba(0,0,0,0.55)",
          }}
        >
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
            style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
          />
          <Animated.View
            entering={ZoomIn.duration(180)}
            accessibilityViewIsModal
            style={[
              {
                gap: space(2),
                padding: space(3),
                borderRadius: radius.xl,
                backgroundColor: colors.surfaceRaised,
                borderWidth: 1,
                borderColor: colors.border,
              },
              shadow,
            ]}
          >
            <Text accessibilityRole="header" style={[type.title, { color: colors.text }]}>
              {dialog.title}
            </Text>
            <Text style={[type.body, { color: colors.muted }]}>{dialog.message}</Text>
            <View style={{ gap: space(1.5), marginTop: space(1) }}>
              {dialog.actions.map((action) => {
                const choose = () => {
                  onClose();
                  action.onPress();
                };
                if (action.variant === "danger") {
                  return (
                    <Pressable
                      key={action.label}
                      onPress={choose}
                      accessibilityRole="button"
                      style={({ pressed }) => ({
                        minHeight: 48,
                        alignItems: "center",
                        justifyContent: "center",
                        opacity: pressed ? 0.6 : 1,
                      })}
                    >
                      <Text style={[type.label, { color: colors.danger }]}>{action.label}</Text>
                    </Pressable>
                  );
                }
                return (
                  <Button
                    key={action.label}
                    label={action.label}
                    variant={action.variant ?? "secondary"}
                    onPress={choose}
                  />
                );
              })}
            </View>
          </Animated.View>
        </Animated.View>
      )}
    </Modal>
  );
}
