// Add / Edit Round. No mockup: the hole editor follows the Scorecard (mockup-08-scorecard.png).
// Par and yardage are entered by hand (in the golfer's unit from Profile, saved as yards). Picking
// a course you've played before copies its pars and yardages from your last round there. Open
// with ?id=<round id> to edit a saved round.
import Ionicons from "@expo/vector-icons/Ionicons";
import { router, useLocalSearchParams } from "expo-router";
import { useState, type ComponentProps, type ReactNode } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import BackHeader from "@/components/BackHeader";
import Button from "@/components/Button";
import Chip from "@/components/Chip";
import Input from "@/components/Input";
import ScoreGrid from "@/components/ScoreGrid";
import { useSavedCourses } from "@/hooks/useSavedCourses";
import { useUnits } from "@/services/profile";
import { newRoundId, useRounds } from "@/services/rounds";
import { useTheme } from "@/theme";
import type { HolesPlayed, HoleScore, Round } from "@/types/round";
import { confirmAction } from "@/utils/confirm";
import { addDays, formatDayDate, formatShortDate, todayISO } from "@/utils/date";
import { formatYards, fromYards, toYards } from "@/utils/distance";
import {
  formatToPar,
  HOLE_RANGE,
  nines,
  scoredHoles,
  scoreName,
  toPar,
  totalStrokes,
} from "@/utils/scoring";

const HOLE_CHOICES: { key: HolesPlayed; label: string }[] = [
  { key: "18", label: "18 holes" },
  { key: "front9", label: "Front 9" },
  { key: "back9", label: "Back 9" },
];
const TEES = ["Black", "Blue", "White", "Red"];
const PARS = [3, 4, 5];
const MAX_STROKES = 15;
const MAX_PUTTS = 10;
const MAX_SUGGESTIONS = 6;

/** The form keeps all 18 holes so switching between 18 / Front 9 / Back 9 loses nothing */
type Draft = {
  courseName: string;
  courseId: string | null;
  playedOn: string;
  holesPlayed: HolesPlayed;
  tees: string | null;
  holes: HoleScore[];
};

const blankHole = (number: number): HoleScore => ({
  number,
  par: 4,
  yards: null,
  strokes: null,
  putts: null,
  fairwayHit: null,
  gir: null,
});

function draftFrom(round?: Round): Draft {
  const holes = Array.from({ length: 18 }, (_, i) => blankHole(i + 1));
  for (const hole of round?.holes ?? []) holes[hole.number - 1] = { ...hole };
  return {
    courseName: round?.courseName ?? "",
    courseId: round?.courseId ?? null,
    playedOn: round?.playedOn ?? todayISO(),
    holesPlayed: round?.holesPlayed ?? "18",
    tees: round?.tees ?? null,
    holes,
  };
}

export default function EditRoundScreen() {
  const { colors, screenPadding, space } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { getRound, loading } = useRounds();
  const existing = id ? getRound(id) : undefined;

  // Wait for the saved round before building the form, so its first state is the saved values
  if (id && !existing) {
    return (
      <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.bg }}>
        <View style={{ padding: screenPadding }}>
          <BackHeader title="Edit Round" fallback="/stats" />
          {loading && (
            <ActivityIndicator color={colors.primary} style={{ paddingVertical: space(6) }} />
          )}
        </View>
      </SafeAreaView>
    );
  }
  return <RoundForm key={existing?.id ?? "new"} existing={existing} />;
}

function RoundForm({ existing }: { existing?: Round }) {
  const { colors, type, radius, shadow, screenPadding, space } = useTheme();
  const { rounds, saveRound } = useRounds();
  const { favourites, recent } = useSavedCourses();
  const unit = useUnits();
  const [initial] = useState(() => draftFrom(existing));
  const [draft, setDraft] = useState(initial);
  const [first, last] = HOLE_RANGE[draft.holesPlayed];
  const [current, setCurrent] = useState(first);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const played = draft.holes.slice(first - 1, last);
  const hole = draft.holes[current - 1];
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  const today = todayISO();

  const card = [
    {
      padding: space(2.5),
      gap: space(2),
      borderRadius: radius.lg,
      backgroundColor: colors.surface,
    },
    shadow,
  ];

  // ----- Course suggestions: courses from past rounds, then favourites and recent from Play -----
  const typed = draft.courseName.trim().toLowerCase();
  const seen = new Set<string>();
  const suggestions = [
    ...rounds.map((r) => ({ name: r.courseName, id: r.courseId })),
    ...favourites.map((c) => ({ name: c.name, id: c.id })),
    ...recent.map((c) => ({ name: c.name, id: c.id })),
  ]
    .filter((c) => {
      const key = c.name.trim().toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return key !== typed && (!typed || key.includes(typed));
    })
    .slice(0, MAX_SUGGESTIONS);

  function update(changes: Partial<Draft>) {
    setDraft((d) => ({ ...d, ...changes }));
    setError(null);
  }

  function updateHole(changes: Partial<HoleScore>) {
    setDraft((d) => ({
      ...d,
      holes: d.holes.map((h) => (h.number === current ? { ...h, ...changes } : h)),
    }));
    setError(null);
  }

  /** Picks a course and copies par and yardage from the last round played there */
  function pickCourse(name: string, courseId: string | null) {
    const key = name.trim().toLowerCase();
    const previous = rounds.find(
      (r) =>
        r.id !== existing?.id &&
        ((courseId && r.courseId === courseId) || r.courseName.trim().toLowerCase() === key),
    );
    setDraft((d) => {
      if (!previous) return { ...d, courseName: name, courseId };
      const layout = new Map(previous.holes.map((h) => [h.number, h]));
      return {
        ...d,
        courseName: name,
        courseId,
        holes: d.holes.map((h) => {
          const before = layout.get(h.number);
          return before ? { ...h, par: before.par, yards: before.yards } : h;
        }),
      };
    });
    setNotice(
      previous
        ? `Pars and yardages copied from your round on ${formatShortDate(previous.playedOn)}.`
        : null,
    );
    setError(null);
  }

  function chooseHoles(holesPlayed: HolesPlayed) {
    const [from, to] = HOLE_RANGE[holesPlayed];
    update({ holesPlayed });
    if (current < from || current > to) setCurrent(from);
  }

  // ----- Hole editing -----
  const setPar = (par: number) =>
    updateHole({ par, fairwayHit: par === 3 ? null : hole.fairwayHit });

  // Typed in the golfer's unit, saved in yards
  const setYards = (text: string) => {
    const digits = text.replace(/\D/g, "").slice(0, 3);
    updateHole({ yards: digits ? toYards(Number(digits), unit) : null });
  };

  const changeStrokes = (delta: 1 | -1) => {
    const next =
      hole.strokes === null
        ? Math.max(1, hole.par + (delta < 0 ? -1 : 0))
        : Math.min(MAX_STROKES, Math.max(1, hole.strokes + delta));
    updateHole({ strokes: next, putts: hole.putts === null ? null : Math.min(hole.putts, next) });
  };

  const changePutts = (delta: 1 | -1) => {
    const limit = Math.min(MAX_PUTTS, hole.strokes ?? MAX_PUTTS);
    const next =
      hole.putts === null ? (delta > 0 ? 1 : 0) : Math.min(limit, Math.max(0, hole.putts + delta));
    updateHole({ putts: next });
  };

  // ----- Leaving and saving -----
  function leave() {
    if (router.canGoBack()) router.back();
    else router.replace("/stats");
  }

  function handleBack() {
    if (!dirty) return leave();
    confirmAction({
      title: "Discard changes?",
      message: existing
        ? "Your changes to this round won't be saved."
        : "This round won't be saved.",
      confirmText: "Discard",
      destructive: true,
      onConfirm: leave,
    });
  }

  function handleSave() {
    if (!draft.courseName.trim()) {
      setError("Enter the course name.");
      return;
    }
    const scored = scoredHoles(played).length;
    if (scored === 0) {
      setError("Enter a score for at least one hole.");
      return;
    }
    const missing = played.length - scored;
    if (missing > 0) {
      confirmAction({
        title: `${missing} hole${missing === 1 ? " has" : "s have"} no score`,
        message: "Save the round anyway? Stats only include rounds with every hole scored.",
        confirmText: "Save",
        onConfirm: save,
      });
    } else {
      void save();
    }
  }

  async function save() {
    const now = new Date().toISOString();
    const round: Round = {
      id: existing?.id ?? newRoundId(),
      courseName: draft.courseName.trim(),
      courseId: draft.courseId,
      playedOn: draft.playedOn,
      holesPlayed: draft.holesPlayed,
      tees: draft.tees,
      holes: played.map((h) => ({ ...h, fairwayHit: h.par >= 4 ? h.fairwayHit : null })),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    setSaving(true);
    try {
      await saveRound(round);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save the round. Try again.");
      setSaving(false);
      return;
    }
    leave();
    // A new round ends on its summary; an edited one goes back to Round Details
    if (!existing) router.push({ pathname: "/round/summary", params: { id: round.id } });
  }

  const thru = scoredHoles(played).length;
  const isLast = current === last;

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: screenPadding, paddingTop: space(1), gap: space(2) }}
        >
          <BackHeader title={existing ? "Edit Round" : "Add Round"} onBack={handleBack} />

          {/* ----- Round details ----- */}
          <View style={card}>
            <Input
              label="Course"
              value={draft.courseName}
              onChangeText={(courseName) => {
                update({ courseName, courseId: null });
                setNotice(null);
              }}
              placeholder="e.g. Pine Ridge Golf Club"
              autoCapitalize="words"
              returnKeyType="done"
            />
            {suggestions.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ gap: space(1) }}
                style={{ marginTop: -space(1) }}
              >
                {suggestions.map((s) => (
                  <Chip
                    key={s.name}
                    label={s.name}
                    icon="golf-outline"
                    onPress={() => pickCourse(s.name, s.id)}
                    accessibilityLabel={`Use ${s.name}`}
                  />
                ))}
              </ScrollView>
            )}
            {notice && <Text style={[type.caption, { color: colors.success }]}>{notice}</Text>}

            <Field label="Date">
              <View style={{ flexDirection: "row", alignItems: "center", gap: space(1) }}>
                <RoundIconButton
                  icon="chevron-back"
                  label="Previous day"
                  onPress={() => update({ playedOn: addDays(draft.playedOn, -1) })}
                />
                <Text style={[type.label, { flex: 1, textAlign: "center", color: colors.text }]}>
                  {draft.playedOn === today ? "Today" : formatDayDate(draft.playedOn)}
                </Text>
                <RoundIconButton
                  icon="chevron-forward"
                  label="Next day"
                  disabled={draft.playedOn >= today}
                  onPress={() => update({ playedOn: addDays(draft.playedOn, 1) })}
                />
              </View>
            </Field>

            <Field label="Holes">
              <ChipRow>
                {HOLE_CHOICES.map((c) => (
                  <Chip
                    key={c.key}
                    label={c.label}
                    selected={draft.holesPlayed === c.key}
                    onPress={() => chooseHoles(c.key)}
                  />
                ))}
              </ChipRow>
            </Field>

            <Field label="Tees (optional)">
              <ChipRow>
                {TEES.map((t) => (
                  <Chip
                    key={t}
                    label={t}
                    selected={draft.tees === t}
                    onPress={() => update({ tees: draft.tees === t ? null : t })}
                  />
                ))}
              </ChipRow>
            </Field>
          </View>

          {/* ----- One hole at a time, like the Scorecard ----- */}
          <View style={card}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <RoundIconButton
                icon="chevron-back"
                label="Previous hole"
                disabled={current === first}
                onPress={() => setCurrent((n) => n - 1)}
              />
              <View style={{ flex: 1, alignItems: "center" }}>
                <Text accessibilityRole="header" style={[type.title, { color: colors.text }]}>
                  Hole {current}
                </Text>
                <Text style={[type.body, { color: colors.muted }]}>
                  Par {hole.par}
                  {hole.yards ? `  •  ${formatYards(hole.yards, unit)}` : ""}
                </Text>
              </View>
              <RoundIconButton
                icon="chevron-forward"
                label="Next hole"
                disabled={isLast}
                onPress={() => setCurrent((n) => n + 1)}
              />
            </View>

            <View style={{ flexDirection: "row", gap: space(2), alignItems: "flex-end" }}>
              <Field label="Par" style={{ flex: 0 }}>
                <ChipRow>
                  {PARS.map((p) => (
                    <Chip
                      key={p}
                      label={String(p)}
                      selected={hole.par === p}
                      onPress={() => setPar(p)}
                      accessibilityLabel={`Par ${p}`}
                    />
                  ))}
                </ChipRow>
              </Field>
              <View style={{ flex: 1 }}>
                <Input
                  label={unit === "yards" ? "Yards (optional)" : "Metres (optional)"}
                  value={hole.yards === null ? "" : String(fromYards(hole.yards, unit))}
                  onChangeText={setYards}
                  placeholder="–"
                  keyboardType="number-pad"
                  maxLength={3}
                  style={{ height: 40 }}
                />
              </View>
            </View>

            {/* Strokes */}
            <View style={{ alignItems: "center", gap: space(0.5) }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: space(3) }}>
                <RoundIconButton
                  icon="remove"
                  label="One less stroke"
                  size={64}
                  onPress={() => changeStrokes(-1)}
                />
                <Text
                  accessibilityLabel={
                    hole.strokes === null ? "Not scored" : `${hole.strokes} strokes`
                  }
                  style={[
                    type.display,
                    {
                      minWidth: 72,
                      textAlign: "center",
                      fontSize: 64,
                      lineHeight: 72,
                      color: hole.strokes === null ? colors.muted : colors.text,
                    },
                  ]}
                >
                  {hole.strokes ?? "–"}
                </Text>
                <RoundIconButton
                  icon="add"
                  label="One more stroke"
                  size={64}
                  onPress={() => changeStrokes(1)}
                />
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: space(1.5) }}>
                <Text style={[type.label, { color: colors.primary }]}>
                  {hole.strokes === null ? "Tap + to score" : scoreName(hole.strokes, hole.par)}
                </Text>
                {hole.strokes !== null && (
                  <Pressable
                    onPress={() => updateHole({ strokes: null, putts: null })}
                    accessibilityRole="button"
                    accessibilityLabel={`Clear score for hole ${current}`}
                    hitSlop={8}
                    style={{ minHeight: 32, justifyContent: "center" }}
                  >
                    <Text style={[type.caption, { color: colors.skyText }]}>Clear</Text>
                  </Pressable>
                )}
              </View>
            </View>

            {hole.par >= 4 && (
              <YesNoRow
                label="Fairway hit"
                value={hole.fairwayHit}
                onChange={(fairwayHit) => updateHole({ fairwayHit })}
              />
            )}
            <YesNoRow
              label="Green in regulation"
              value={hole.gir}
              onChange={(gir) => updateHole({ gir })}
            />
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Text style={[type.subtitle, { flex: 1, color: colors.text }]}>Putts</Text>
              <RoundIconButton
                icon="remove"
                label="One less putt"
                onPress={() => changePutts(-1)}
              />
              <Text
                accessibilityLabel={
                  hole.putts === null ? "Putts not recorded" : `${hole.putts} putts`
                }
                style={[type.sectionTitle, { width: 48, textAlign: "center", color: colors.text }]}
              >
                {hole.putts ?? "–"}
              </Text>
              <RoundIconButton icon="add" label="One more putt" onPress={() => changePutts(1)} />
            </View>
          </View>

          {nines(played).map((nine) => (
            <View key={nine.label} style={{ gap: space(1) }}>
              <Text style={[type.heading, { color: colors.text }]}>{nine.label}</Text>
              <ScoreGrid holes={nine.holes} selectedHole={current} onSelectHole={setCurrent} />
            </View>
          ))}

          {thru > 0 && (
            <Text style={[type.sectionTitle, { color: colors.primary }]}>
              Thru {thru}: {totalStrokes(played)} ({formatToPar(toPar(played))})
            </Text>
          )}

          {error && (
            <Text accessibilityRole="alert" style={[type.body, { color: colors.danger }]}>
              {error}
            </Text>
          )}

          {!isLast && <Button label="Next Hole" onPress={() => setCurrent((n) => n + 1)} />}
          <Button
            label={existing ? "Save Changes" : "Save Round"}
            variant={isLast ? "primary" : "secondary"}
            onPress={handleSave}
            loading={saving}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ---------- Small pieces used only on this screen ----------

function Field({
  label,
  children,
  style,
}: {
  label: string;
  children: ReactNode;
  style?: { flex?: number };
}) {
  const { colors, type, space } = useTheme();
  return (
    <View style={[{ gap: space(1) }, style]}>
      <Text style={[type.small, { color: colors.muted }]}>{label}</Text>
      {children}
    </View>
  );
}

function ChipRow({ children }: { children: ReactNode }) {
  const { space } = useTheme();
  return <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space(1) }}>{children}</View>;
}

function RoundIconButton({
  icon,
  label,
  onPress,
  disabled = false,
  size = 48,
}: {
  icon: ComponentProps<typeof Ionicons>["name"];
  label: string;
  onPress: () => void;
  disabled?: boolean;
  size?: number;
}) {
  const { colors, radius } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => ({
        width: size,
        height: size,
        borderRadius: radius.pill,
        borderWidth: 1.5,
        borderColor: colors.border,
        backgroundColor: colors.surface,
        alignItems: "center",
        justifyContent: "center",
        opacity: disabled ? 0.35 : pressed ? 0.7 : 1,
      })}
    >
      <Ionicons name={icon} size={size > 48 ? 28 : 20} color={colors.text} />
    </Pressable>
  );
}

/** Yes / No pair. Tapping the selected answer again clears it (not recorded). */
function YesNoRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean | null;
  onChange: (value: boolean | null) => void;
}) {
  const { colors, type, space } = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: space(1) }}>
      <Text style={[type.subtitle, { flex: 1, color: colors.text }]}>{label}</Text>
      <Chip
        label="Yes"
        selected={value === true}
        onPress={() => onChange(value === true ? null : true)}
        accessibilityLabel={`${label}: yes`}
      />
      <Chip
        label="No"
        selected={value === false}
        onPress={() => onChange(value === false ? null : false)}
        accessibilityLabel={`${label}: no`}
      />
    </View>
  );
}
