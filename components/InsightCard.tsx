// InsightCard.tsx — light blue tip box ("Caddie insight") used on Stats and Round Summary
import { Text, View } from "react-native";
import { useTheme } from "../theme";

type Props = {
  text: string;
  title?: string;
  /** Small grey line under the tip */
  footnote?: string;
};

export default function InsightCard({ text, title = "Caddie insight", footnote }: Props) {
  const { colors, type, radius, space } = useTheme();
  return (
    <View
      style={{
        padding: space(2.5),
        gap: space(1),
        borderRadius: radius.lg,
        backgroundColor: colors.skyTint,
      }}
    >
      <Text style={[type.label, { color: colors.skyText }]}>{title}</Text>
      <Text style={[type.body, { color: colors.text }]}>{text}</Text>
      {!!footnote && <Text style={[type.caption, { color: colors.muted }]}>{footnote}</Text>}
    </View>
  );
}
