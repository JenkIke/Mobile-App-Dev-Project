import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ClubSheet from "@/components/ClubSheet";
import { useBag } from "@/services/bag";
import { clubById, MAX_CLUBS } from "@/services/clubs";
import { useUnits } from "@/services/profile";
import { useTheme } from "@/theme";
import { formatYards, fromYards, unitName } from "@/utils/distance";

export default function Bag() {
  const { colors, type, radius, screenPadding, space, shadow } = useTheme();
  const { clubs, loading, full } = useBag();
  const unit = useUnits();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editClubId, setEditClubId] = useState<string | null>(null);
  const [sheetKey, setSheetKey] = useState(0);

  const longest = Math.max(0, ...clubs.map((c) => c.carryYds ?? 0));

  function openSheet(clubId: string | null) {
    setEditClubId(clubId);
    setSheetKey((k) => k + 1);
    setSheetOpen(true);
  }

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: screenPadding, gap: space(2) }}>
        <View style={{ gap: space(0.5) }}>
          <Text style={[type.title, { color: colors.text }]}>My Bag</Text>
          <Text style={[type.small, { color: colors.muted }]}>Average carry for each club</Text>
        </View>

        <View
          style={[
            {
              paddingHorizontal: space(2),
              borderRadius: radius.lg,
              backgroundColor: colors.surface,
            },
            shadow,
          ]}
        >
          {loading ? (
            <ActivityIndicator color={colors.primary} style={{ paddingVertical: space(4) }} />
          ) : clubs.length === 0 ? (
            <View style={{ paddingVertical: space(4), alignItems: "center", gap: space(1) }}>
              <Ionicons name="golf-outline" size={32} color={colors.muted} />
              <Text style={[type.heading, { color: colors.text }]}>Your bag is empty</Text>
              <Text style={[type.body, { color: colors.muted, textAlign: "center" }]}>
                Add the clubs you carry, up to {MAX_CLUBS}.
              </Text>
            </View>
          ) : (
            clubs.map((c, i) => {
              const club = clubById(c.clubId);
              if (!club) return null;
              const fill = c.carryYds && longest ? c.carryYds / longest : 0;
              return (
                <Pressable
                  key={c.clubId}
                  onPress={() => openSheet(c.clubId)}
                  accessibilityRole="button"
                  accessibilityLabel={`${club.name}, ${
                    c.carryYds ? `${fromYards(c.carryYds, unit)} ${unitName(unit)}` : "no distance yet"
                  }. Edit`}
                  style={({ pressed }) => ({
                    flexDirection: "row",
                    alignItems: "center",
                    gap: space(2),
                    paddingVertical: space(2),
                    borderTopWidth: i === 0 ? 0 : 1,
                    borderTopColor: colors.border,
                    opacity: pressed ? 0.6 : 1,
                  })}
                >
                  <Text style={[type.label, { color: colors.text, width: 72 }]}>{club.name}</Text>
                  <View
                    style={{
                      flex: 1,
                      height: 8,
                      borderRadius: radius.pill,
                      backgroundColor: colors.border,
                      overflow: "hidden",
                    }}
                  >
                    <View
                      style={{
                        width: `${fill * 100}%`,
                        height: "100%",
                        borderRadius: radius.pill,
                        backgroundColor: colors.primaryLight,
                      }}
                    />
                  </View>
                  <Text style={[type.body, { color: colors.muted, width: 64, textAlign: "right" }]}>
                    {c.carryYds ? formatYards(c.carryYds, unit) : "—"}
                  </Text>
                </Pressable>
              );
            })
          )}
        </View>

        <Pressable
          onPress={() => openSheet(null)}
          disabled={loading}
          accessibilityRole="button"
          accessibilityLabel="Add club"
          style={({ pressed }) => ({
            height: 52,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: space(1),
            borderRadius: radius.md,
            borderWidth: 1.5,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            opacity: loading ? 0.5 : pressed ? 0.85 : 1,
          })}
        >
          <Ionicons name="add" size={20} color={colors.primary} />
          <Text style={[type.label, { color: colors.primary }]}>Add Club</Text>
        </Pressable>
        {full && (
          <Text style={[type.caption, { color: colors.muted, textAlign: "center" }]}>
            {MAX_CLUBS} of {MAX_CLUBS} clubs — your bag is full.
          </Text>
        )}
      </ScrollView>

      <ClubSheet
        key={sheetKey}
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        editClubId={editClubId}
      />
    </SafeAreaView>
  );
}
