import Slider from "@react-native-community/slider";
import { useBag } from "@/services/bag";
import {
  CATEGORIES,
  CATEGORY_LABEL,
  clubById,
  CLUBS,
  formatLoft,
  MAX_CLUBS,
  type Club,
} from "@/services/clubs";
import { useUnits } from "@/services/profile";
import { fromYards, toYards, unitName } from "@/utils/distance";
import { useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../theme";
import Button from "./Button";
import Chip from "./Chip";
import Input from "./Input";

type Props = {
  visible: boolean;
  onClose: () => void;
  editClubId?: string | null;
};

/** Longest carry accepted, in yards */
const MAX_CARRY = 450;
const LOFT_STEP = 0.5;

function typicalLoft({ loft }: Club) {
  return Math.round((loft.min + loft.max) / 2 / LOFT_STEP) * LOFT_STEP;
}

export default function ClubSheet({ visible, onClose, editClubId }: Props) {
  const { colors, type, radius, screenPadding, space } = useTheme();
  const insets = useSafeAreaInsets();
  const bag = useBag();
  const editing = editClubId ? clubById(editClubId) : undefined;

  const [selected, setSelected] = useState<string[]>([]);
  const current = bag.clubs.find((c) => c.clubId === editClubId);
  // Carry is typed in the golfer's unit (Profile) and saved in yards
  const unit = useUnits();
  const maxCarry = fromYards(MAX_CARRY, unit);
  const [initialCarry] = useState(() =>
    current?.carryYds != null ? String(fromYards(current.carryYds, unit)) : "",
  );
  const [carry, setCarry] = useState(initialCarry);
  const [loft, setLoft] = useState<number | null>(() => current?.loft ?? null);
  const sliding = useRef(false);

  const carryNumber = carry.trim() === "" ? null : Number(carry);
  const carryValid =
    carryNumber === null ||
    (Number.isInteger(carryNumber) && carryNumber > 0 && carryNumber <= maxCarry);
  const room = MAX_CLUBS - bag.clubs.length;
  const showCarry = editing !== undefined || selected.length === 1;
  const detailClub = editing ?? (selected.length === 1 ? clubById(selected[0]) : undefined);
  const canSave = (editing !== undefined || selected.length > 0) && (!showCarry || carryValid);

  function toggle(clubId: string) {
    setLoft(null);
    setSelected((current) =>
      current.includes(clubId)
        ? current.filter((id) => id !== clubId)
        : current.length < room
          ? [...current, clubId]
          : current,
    );
  }

  function save() {
    if (!canSave) return;
    // Unchanged carry keeps its saved yards, so converting to metres and back can't shift it
    const carryYds =
      carry === initialCarry && current
        ? current.carryYds
        : carryNumber === null
          ? null
          : toYards(carryNumber, unit);
    const details = showCarry ? { carryYds, loft } : { carryYds: null, loft: null };
    if (editing) bag.updateClub(editing.id, details);
    else for (const id of selected) bag.addClub(id, details);
    onClose();
  }

  function remove() {
    if (editing) bag.removeClub(editing.id);
    onClose();
  }

  const available = CLUBS.filter((c) => !bag.has(c.id));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close"
        style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1, justifyContent: "flex-end" }}
        pointerEvents="box-none"
      >
        <View
          style={{
            maxHeight: "85%",
            gap: space(2),
            padding: screenPadding,
            paddingBottom: Math.max(insets.bottom, space(1)) + space(2),
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            backgroundColor: colors.surfaceRaised,
          }}
        >
          <Text style={[type.sectionTitle, { color: colors.text }]}>
            {editing ? editing.name : "Add Clubs"}
          </Text>
          {!editing && !bag.full && (
            <Text style={[type.caption, { color: colors.muted, marginTop: -space(1) }]}>
              {selected.length} selected · room for {room} more
            </Text>
          )}

          {!editing &&
            (bag.full ? (
              <Text style={[type.body, { color: colors.muted }]}>
                Your bag is full ({MAX_CLUBS} clubs). Remove a club to add another.
              </Text>
            ) : (
              <ScrollView
                style={{ flexShrink: 1 }}
                contentContainerStyle={{ gap: space(1.5) }}
                keyboardShouldPersistTaps="handled"
              >
                {CATEGORIES.map((category) => {
                  const clubs = available.filter((c) => c.category === category);
                  if (clubs.length === 0) return null;
                  return (
                    <View key={category} style={{ gap: space(1) }}>
                      <Text style={[type.overline, { color: colors.muted }]}>
                        {CATEGORY_LABEL[category]}
                      </Text>
                      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space(1) }}>
                        {clubs.map((c) => (
                          <Chip
                            key={c.id}
                            label={c.name}
                            selected={selected.includes(c.id)}
                            icon={selected.includes(c.id) ? "checkmark" : undefined}
                            onPress={() => toggle(c.id)}
                            accessibilityLabel={`${c.name}, ${c.loft.min} to ${c.loft.max} degrees loft`}
                          />
                        ))}
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
            ))}

          {showCarry && (
            <View style={{ gap: space(0.5) }}>
              <Input
                label={`Average carry (${unitName(unit)}, optional)`}
                value={carry}
                onChangeText={(t) => setCarry(t.replace(/[^0-9]/g, ""))}
                keyboardType="number-pad"
                placeholder={`e.g. ${fromYards(150, unit)}`}
                maxLength={3}
                returnKeyType="done"
                onSubmitEditing={save}
              />
              {!carryValid && (
                <Text style={[type.caption, { color: colors.danger }]}>
                  Enter a distance between 1 and {maxCarry} {unitName(unit)}.
                </Text>
              )}
            </View>
          )}
          {showCarry && detailClub && (
            <View style={{ gap: space(0.5) }}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Text style={[type.small, { color: colors.muted, flex: 1 }]}>Loft (optional)</Text>
                {loft !== null && (
                  <Pressable
                    onPress={() => setLoft(null)}
                    accessibilityRole="button"
                    accessibilityLabel="Clear loft"
                    hitSlop={8}
                  >
                    <Text style={[type.small, { color: colors.skyText }]}>Clear</Text>
                  </Pressable>
                )}
              </View>
              <Text style={[type.label, { color: loft === null ? colors.muted : colors.text }]}>
                {loft === null ? "Not set" : `${loft}°`}
              </Text>
              <Slider
                minimumValue={detailClub.loft.min}
                maximumValue={detailClub.loft.max}
                step={LOFT_STEP}
                value={loft ?? typicalLoft(detailClub)}
                onSlidingStart={() => {
                  sliding.current = true;
                }}
                onValueChange={(v) => {
                  if (sliding.current) setLoft(Math.round(v / LOFT_STEP) * LOFT_STEP);
                }}
                onSlidingComplete={(v) => {
                  sliding.current = false;
                  setLoft(Math.round(v / LOFT_STEP) * LOFT_STEP);
                }}
                minimumTrackTintColor={colors.primaryLight}
                maximumTrackTintColor={colors.border}
                thumbTintColor={colors.primary}
                accessibilityLabel={`${detailClub.name} loft`}
                style={{ height: 40, opacity: loft === null ? 0.6 : 1 }}
              />
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={[type.caption, { color: colors.muted }]}>{detailClub.loft.min}°</Text>
                <Text style={[type.caption, { color: colors.muted }]}>
                  Usual {formatLoft(detailClub)}
                </Text>
                <Text style={[type.caption, { color: colors.muted }]}>{detailClub.loft.max}°</Text>
              </View>
            </View>
          )}
          {!editing && selected.length > 1 && (
            <Text style={[type.caption, { color: colors.muted }]}>
              Tap a club in your bag afterwards to add its carry distance and loft.
            </Text>
          )}

          <View style={{ flexDirection: "row", gap: space(1.5) }}>
            {editing ? (
              <Button label="Remove" variant="secondary" onPress={remove} style={{ flex: 1 }} />
            ) : (
              <Button label="Cancel" variant="secondary" onPress={onClose} style={{ flex: 1 }} />
            )}
            <Button
              label={
                editing
                  ? "Save"
                  : selected.length > 1
                    ? `Add ${selected.length} Clubs`
                    : "Add to Bag"
              }
              onPress={save}
              disabled={!canSave}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
