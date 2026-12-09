// CourseCard.tsx — one golf course: name, distance, public/private and rating (Figma: CourseCard).
// Tapping it opens it up to show the address with Save favourite, Get directions and Start round.
// The star saves it as a favourite: outlined when not saved, filled when saved. Courses with hole
// data get a yellow "Tracking" badge; on the others, Start round is replaced by a short note.
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { ACCESS_LABEL, type CourseAccess } from "@/services/courses";
import { useTheme, type ColorName } from "../theme";
import Button from "./Button";

type CourseCardProps = {
  name: string;
  /** e.g. "2.4 km"; hidden when unknown */
  distance?: string | null;
  access: CourseAccess;
  rating?: number | null;
  ratingCount?: number;
  address?: string | null;
  favourite?: boolean;
  /** Open with the action buttons showing */
  expanded?: boolean;
  /** Tap on the card itself: open or close it */
  onPress?: () => void;
  onToggleFavourite?: () => void;
  onDirections?: () => void;
  /** Only given for courses with hole data; without it the card says tracking isn't available */
  onStartRound?: () => void;
};

// Badge colours per access type, from the theme tokens
const BADGE: Record<CourseAccess, { bg: ColorName; fg: ColorName }> = {
  public: { bg: "tint", fg: "primary" },
  semi_private: { bg: "skyTint", fg: "skyText" },
  private: { bg: "bg", fg: "danger" },
  unknown: { bg: "bg", fg: "muted" },
};

export default function CourseCard({
  name,
  distance,
  access,
  rating,
  ratingCount = 0,
  address,
  favourite = false,
  expanded = false,
  onPress,
  onToggleFavourite,
  onDirections,
  onStartRound,
}: CourseCardProps) {
  const { colors, course, type, radius, shadow, space } = useTheme();
  const badge = BADGE[access];
  const tracked = !!onStartRound;
  const details = [
    distance,
    ACCESS_LABEL[access],
    tracked && "round tracking available",
    rating != null && `rated ${rating.toFixed(1)}`,
    favourite && "favourite",
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <View
      style={[
        {
          borderRadius: radius.lg,
          borderWidth: 1.5,
          borderColor: expanded ? colors.primary : "transparent",
          backgroundColor: colors.surface,
        },
        shadow,
      ]}
    >
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessibilityRole={onPress ? "button" : undefined}
        accessibilityLabel={`${name}, ${details}`}
        accessibilityState={{ expanded }}
        accessibilityHint={expanded ? "Closes the course options" : "Shows course options"}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          gap: space(2),
          padding: space(1.5),
          opacity: pressed ? 0.85 : 1,
        })}
      >
        {/* Thumbnail: no course photos yet */}
        <View
          style={{
            width: 64,
            height: 64,
            borderRadius: radius.sm,
            backgroundColor: course.fairway,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons name="golf" size={28} color={course.pin} />
        </View>

        <View style={{ flex: 1, gap: space(0.5) }}>
          <Text style={[type.heading, { color: colors.text }]} numberOfLines={expanded ? 2 : 1}>
            {name}
          </Text>
          <View
            style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: space(1) }}
          >
            {distance && <Text style={[type.body, { color: colors.muted }]}>{distance}</Text>}
            <View
              style={{
                paddingHorizontal: space(1),
                paddingVertical: space(0.25),
                borderRadius: radius.pill,
                borderWidth: access === "unknown" ? 1 : 0,
                borderColor: colors.border,
                backgroundColor: colors[badge.bg],
              }}
            >
              <Text style={[type.caption, { color: colors[badge.fg] }]}>
                {ACCESS_LABEL[access]}
              </Text>
            </View>
            {tracked && (
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: space(0.5),
                  paddingHorizontal: space(1),
                  paddingVertical: space(0.25),
                  borderRadius: radius.pill,
                  backgroundColor: colors.accent,
                }}
              >
                <Ionicons name="flag" size={12} color={colors.onAccent} />
                <Text style={[type.caption, { color: colors.onAccent }]}>Tracking</Text>
              </View>
            )}
          </View>
          {rating != null && (
            <Text style={[type.caption, { color: colors.muted }]}>
              Rated {rating.toFixed(1)}
              {expanded && ratingCount > 0 ? ` (${ratingCount} reviews)` : ""}
            </Text>
          )}
        </View>

        <View style={{ alignItems: "center", gap: space(0.5) }}>
          <Pressable
            onPress={onToggleFavourite}
            disabled={!onToggleFavourite}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={
              favourite ? `Remove ${name} from favourites` : `Save ${name} as a favourite`
            }
            accessibilityState={{ selected: favourite }}
            style={{ padding: space(0.5) }}
          >
            <Ionicons
              name={favourite ? "star" : "star-outline"}
              size={22}
              color={favourite ? colors.accent : colors.muted}
            />
          </Pressable>
          <Ionicons
            name={expanded ? "chevron-up" : "chevron-down"}
            size={20}
            color={colors.muted}
          />
        </View>
      </Pressable>

      {expanded && (
        <Animated.View
          entering={FadeIn.duration(200).delay(80)}
          exiting={FadeOut.duration(100)}
          style={{
            gap: space(1.5),
            paddingHorizontal: space(1.5),
            paddingBottom: space(1.5),
          }}
        >
          {address && (
            <View style={{ flexDirection: "row", gap: space(1) }}>
              <Ionicons name="location-outline" size={16} color={colors.muted} />
              <Text style={[type.caption, { flex: 1, color: colors.muted }]}>{address}</Text>
            </View>
          )}
          <View style={{ flexDirection: "row", gap: space(1.5) }}>
            <Button
              label={favourite ? "Saved" : "Save favourite"}
              icon={favourite ? "star" : "star-outline"}
              variant="secondary"
              onPress={onToggleFavourite}
              style={{ flex: 1 }}
            />
            <Button
              label="Get directions"
              icon="navigate-outline"
              variant="secondary"
              onPress={onDirections}
              style={{ flex: 1 }}
            />
          </View>
          {onStartRound ? (
            <Button label="Start round" icon="golf" onPress={onStartRound} />
          ) : (
            <View style={{ flexDirection: "row", gap: space(1) }}>
              <Ionicons name="information-circle-outline" size={16} color={colors.muted} />
              <Text style={[type.caption, { flex: 1, color: colors.muted }]}>
                Round tracking isn&apos;t available for this course yet. Courses you can track have
                a yellow pin and a Tracking badge.
              </Text>
            </View>
          )}
        </Animated.View>
      )}
    </View>
  );
}
