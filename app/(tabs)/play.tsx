// Play: Select Course (mockup-04-course-select.png). Golf courses on a map and in a list:
// Nearby (verified first, then unverified), Favourites and Recent, with filters for course type
// and search distance. Tapping a course or its pin moves it to the top with Save favourite and
// Get directions (opens the Google Maps app). Only courses with bundled hole data
// (services/courseHoles.ts) can start a round: they have yellow pins and a Tracking badge.
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  type FlatList,
  ActivityIndicator,
  Alert,
  Pressable,
  Linking,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, { LinearTransition } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import Button from "@/components/Button";
import Chip from "@/components/Chip";
import CourseCard from "@/components/CourseCard";
import CourseFilterSheet, { ALL_ACCESS } from "@/components/CourseFilterSheet";
import CourseLegend from "@/components/CourseLegend";
import CourseMap from "@/components/CourseMap";
import { useNearbyCourses } from "@/hooks/useNearbyCourses";
import { useSavedCourses } from "@/hooks/useSavedCourses";
import { hasHoleData, TEST_COURSE_ID, TRACKED_COURSE_COUNT } from "@/services/courseHoles";
import {
  byAccess,
  DEFAULT_RADIUS_KM,
  openInGoogleMaps,
  type CourseAccess,
  type NearbyCourse,
} from "@/services/courses";
import { useTheme } from "@/theme";
import { distanceMeters, formatDistance, type LatLng } from "@/utils/distance";

type Tab = "nearby" | "favourites" | "recent";

const TABS: { key: Tab; label: string }[] = [
  { key: "nearby", label: "Nearby" },
  { key: "favourites", label: "Favourites" },
  { key: "recent", label: "Recent" },
];

/** Nearest first when we know where the golfer is, then verified before unverified */
function sortCourses(list: NearbyCourse[], position: LatLng | null) {
  const sorted = position
    ? [...list].sort((a, b) => distanceMeters(position, a) - distanceMeters(position, b))
    : [...list];
  return sorted.sort(byAccess); // stable: keeps nearest first within each access type
}

export default function Play() {
  const { colors, type, radius, screenPadding, space } = useTheme();
  const [radiusKm, setRadiusKm] = useState(DEFAULT_RADIUS_KM);
  const [access, setAccess] = useState<CourseAccess[]>(ALL_ACCESS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { status, position, courses, error, offline, refresh } = useNearbyCourses(radiusKm);
  const { favourites, recent, isFavourite, toggleFavourite, addRecent } = useSavedCourses();
  const [tab, setTab] = useState<Tab>("nearby");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const list = useRef<FlatList<NearbyCourse>>(null);

  const activeFilters =
    (access.length < ALL_ACCESS.length ? 1 : 0) + (radiusKm !== DEFAULT_RADIUS_KM ? 1 : 0);

  // Courses for the current tab that match the search and filters. Saved courses pick up
  // newer public/private labels from the latest nearby search.
  const shown = useMemo(() => {
    const latest = new Map(courses.map((c) => [c.id, c]));
    const source =
      tab === "nearby"
        ? courses
        : (tab === "favourites" ? favourites : recent).map((c) => latest.get(c.id) ?? c);
    const q = query.trim().toLowerCase();
    return source.filter(
      (c) => access.includes(c.access) && (!q || c.name.toLowerCase().includes(q)),
    );
  }, [tab, courses, favourites, recent, query, access]);

  const selected = useMemo(
    () => shown.find((c) => c.id === selectedId) ?? null,
    [shown, selectedId],
  );

  // The opened course goes first; it stays the same list row, so it slides up smoothly
  // instead of being swapped for a copy
  const rows = useMemo(() => {
    const others = shown.filter((c) => c.id !== selectedId);
    const ordered = tab === "recent" ? others : sortCourses(others, position);
    return selected ? [selected, ...ordered] : ordered;
  }, [shown, selected, selectedId, tab, position]);

  const distanceTo = (c: NearbyCourse) =>
    position ? formatDistance(distanceMeters(position, c)) : null;

  /** Tap on a card or pin: move it to the top and open it, or close it if already open */
  function select(course: NearbyCourse) {
    if (course.id === selectedId) {
      setSelectedId(null);
      return;
    }
    setSelectedId(course.id);
    addRecent(course);
  }

  // Scroll up so the course that just moved to the top is in view
  useEffect(() => {
    if (selectedId) list.current?.scrollToOffset({ offset: 0, animated: true });
  }, [selectedId]);

  function directions(course: NearbyCourse) {
    addRecent(course);
    openInGoogleMaps(course).catch(() =>
      Alert.alert(
        "Couldn't open Google Maps",
        "Check that Google Maps is installed and try again.",
      ),
    );
  }

  /** Round Setup (mockup-05), for courses with hole data */
  function startRound(course: NearbyCourse) {
    addRecent(course);
    router.push({
      pathname: "/round/setup",
      params: {
        courseId: course.id,
        name: course.name,
        address: course.address ?? "",
        latitude: String(course.latitude),
        longitude: String(course.longitude),
      },
    });
  }

  function changeTab(next: Tab) {
    setTab(next);
    setSelectedId(null);
  }

  function resetFilters() {
    setAccess(ALL_ACCESS);
    setRadiusKm(DEFAULT_RADIUS_KM);
  }

  const card = (c: NearbyCourse, expanded: boolean) => (
    <CourseCard
      name={c.name}
      access={c.access}
      rating={c.rating}
      ratingCount={c.ratingCount}
      address={c.address}
      distance={distanceTo(c)}
      favourite={isFavourite(c.id)}
      expanded={expanded}
      onPress={() => select(c)}
      onToggleFavourite={() => toggleFavourite(c)}
      onDirections={() => directions(c)}
      onStartRound={hasHoleData(c.id) ? () => startRound(c) : undefined}
    />
  );

  const nearbyDenied = tab === "nearby" && status === "denied";

  const header = (
    <View style={{ gap: space(2), marginBottom: space(0.5) }}>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Text style={[type.title, { flex: 1, color: colors.text }]}>Select Course</Text>
        {/* Development only: try hole tracking anywhere, on a short course built where you are */}
        {__DEV__ && (
          <Pressable
            onPress={() =>
              router.push({
                pathname: "/round/setup",
                params: { courseId: TEST_COURSE_ID, name: "Test course" },
              })
            }
            accessibilityRole="button"
            accessibilityLabel="Test round where you are"
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              gap: space(0.5),
              minHeight: 44,
              paddingLeft: space(1),
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <Ionicons name="flask-outline" size={18} color={colors.primary} />
            <Text style={[type.label, { color: colors.primary }]}>Test round</Text>
          </Pressable>
        )}
      </View>

      {/* Search bar */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: space(1.5),
          height: 52,
          paddingHorizontal: space(2),
          borderRadius: radius.sm,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.surface,
        }}
      >
        <Ionicons name="search" size={20} color={colors.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search courses"
          placeholderTextColor={colors.muted}
          accessibilityLabel="Search courses"
          returnKeyType="search"
          style={[type.body, { flex: 1, color: colors.text }]}
        />
      </View>

      {/* Tabs on the left (scroll sideways if the text is large), filter icon on the far right */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: space(1) }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flex: 1 }}
          contentContainerStyle={{ gap: space(1) }}
        >
          {TABS.map((t) => (
            <Chip
              key={t.key}
              label={t.label}
              selected={tab === t.key}
              onPress={() => changeTab(t.key)}
            />
          ))}
        </ScrollView>
        <Pressable
          onPress={() => setFiltersOpen(true)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={activeFilters ? `Filters, ${activeFilters} on` : "Filters"}
          style={({ pressed }) => ({
            width: 40,
            height: 40,
            alignItems: "center",
            justifyContent: "center",
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <Ionicons
            name={activeFilters ? "options" : "options-outline"}
            size={26}
            color={activeFilters ? colors.primary : colors.text}
          />
          {activeFilters > 0 && (
            <View
              style={{
                position: "absolute",
                top: 4,
                right: 4,
                width: 10,
                height: 10,
                borderRadius: radius.pill,
                borderWidth: 2,
                borderColor: colors.bg,
                backgroundColor: colors.accent,
              }}
            />
          )}
        </Pressable>
      </View>

      {!nearbyDenied && (
        <View style={{ gap: space(1) }}>
          <CourseLegend />
          <Text style={[type.caption, { color: colors.muted }]}>
            Round tracking works at {TRACKED_COURSE_COUNT} courses so far, shown with a yellow pin
            and a Tracking badge. You can still find, save and get directions to any course.
          </Text>
          <CourseMap
            position={position}
            courses={shown}
            selectedId={selectedId}
            onSelect={select}
          />
        </View>
      )}

      {tab === "nearby" && status === "error" && (
        <View
          style={{
            padding: space(2),
            gap: space(1),
            borderRadius: radius.lg,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Text accessibilityRole="alert" style={[type.body, { color: colors.danger }]}>
            {error}
          </Text>
          {offline && (
            <Text style={[type.caption, { color: colors.warning }]}>
              Showing courses from your last search.
            </Text>
          )}
          <Button label="Try again" variant="secondary" onPress={refresh} />
        </View>
      )}

      {tab === "nearby" && status === "loading" && shown.length > 0 && (
        <ActivityIndicator color={colors.primary} accessibilityLabel="Loading courses" />
      )}
    </View>
  );

  function emptyState() {
    if (shown.length > 0) return null; // only the selected course is left
    const message = (text: string) => (
      <Text style={[type.body, { color: colors.muted, paddingTop: space(2) }]}>{text}</Text>
    );
    if (query.trim()) return message(`No courses match "${query.trim()}".`);
    if (tab === "favourites" && favourites.length === 0) {
      return message("No favourites yet. Tap the star on a course to save it.");
    }
    if (tab === "recent" && recent.length === 0) {
      return message("Courses you open will show here.");
    }
    if (tab !== "nearby" || (status === "ready" && courses.length > 0)) {
      return (
        <View style={{ gap: space(2), paddingTop: space(2) }}>
          <Text style={[type.body, { color: colors.muted }]}>No courses match your filters.</Text>
          <Button label="Reset filters" variant="secondary" onPress={resetFilters} />
        </View>
      );
    }
    if (status === "denied") {
      return (
        <View style={{ gap: space(2), paddingTop: space(2) }}>
          <Ionicons name="location-outline" size={32} color={colors.primary} />
          <Text style={[type.heading, { color: colors.text }]}>Location is off</Text>
          <Text style={[type.body, { color: colors.muted }]}>
            TeeMetric needs your location to find golf courses near you.
          </Text>
          <Button label="Try again" onPress={refresh} />
          <Button
            label="Open settings"
            variant="secondary"
            onPress={() => Linking.openSettings()}
          />
        </View>
      );
    }
    if (status === "loading") {
      return (
        <View style={{ alignItems: "center", gap: space(1.5), paddingTop: space(4) }}>
          <ActivityIndicator color={colors.primary} />
          <Text style={[type.body, { color: colors.muted }]}>Finding courses near you</Text>
        </View>
      );
    }
    if (status === "error") return null; // the error card above explains it
    return message(
      `No golf courses found within ${radiusKm} km. Try a bigger distance in Filters.`,
    );
  }

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Animated.FlatList
        ref={list}
        // Cards slide into place when one moves to the top or the list changes
        itemLayoutAnimation={LinearTransition.duration(260)}
        data={nearbyDenied ? [] : rows}
        keyExtractor={(c) => c.id}
        ListHeaderComponent={header}
        ListEmptyComponent={emptyState}
        renderItem={({ item }) => card(item, item.id === selectedId)}
        contentContainerStyle={{ padding: screenPadding, gap: space(1.5) }}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          tab === "nearby" ? (
            <RefreshControl
              refreshing={status === "loading" && courses.length > 0}
              onRefresh={refresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          ) : undefined
        }
      />

      <CourseFilterSheet
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        access={access}
        onChangeAccess={setAccess}
        radiusKm={radiusKm}
        onChangeRadius={setRadiusKm}
        onReset={resetFilters}
      />
    </SafeAreaView>
  );
}
