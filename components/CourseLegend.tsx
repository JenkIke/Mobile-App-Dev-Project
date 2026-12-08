// CourseLegend.tsx — what the course pin colours on the Play map mean. pinColor() is shared with
// CourseMap so the legend and the pins always match.
import { Text, View } from "react-native";
import { hasHoleData } from "@/services/courseHoles";
import type { CourseAccess, NearbyCourse } from "@/services/courses";
import { useTheme, type ColorName } from "../theme";

/** Courses with hole tracking stand out in flag yellow; the rest are coloured by access */
const ACCESS_COLOR: Record<CourseAccess, ColorName> = {
  public: "primaryLight",
  semi_private: "sky",
  private: "danger",
  unknown: "muted",
};

export function pinColorName(course: NearbyCourse): ColorName {
  return hasHoleData(course.id) ? "accent" : ACCESS_COLOR[course.access];
}

const ITEMS: { label: string; color: ColorName }[] = [
  { label: "Hole tracking", color: "accent" },
  { label: "Public", color: ACCESS_COLOR.public },
  { label: "Semi-private", color: ACCESS_COLOR.semi_private },
  { label: "Private", color: ACCESS_COLOR.private },
  { label: "Unverified", color: ACCESS_COLOR.unknown },
];

export default function CourseLegend() {
  const { colors, type, space } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`Map colours: ${ITEMS.map((i) => i.label).join(", ")}`}
      style={{ flexDirection: "row", flexWrap: "wrap", columnGap: space(2), rowGap: space(0.75) }}
    >
      {ITEMS.map((item) => (
        <View
          key={item.label}
          style={{ flexDirection: "row", alignItems: "center", gap: space(0.75) }}
        >
          <View
            style={{
              width: 12,
              height: 12,
              borderRadius: 6,
              borderWidth: 1.5,
              borderColor: colors.onMap,
              backgroundColor: colors[item.color],
            }}
          />
          <Text style={[type.caption, { color: colors.muted }]}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}
