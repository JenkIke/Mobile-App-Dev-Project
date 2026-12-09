// ClubPicker.tsx — a row of club chips on Hole View saying which club is being hit. Mark Shot
// saves the selected club with the shot. The row scrolls to keep the selected chip in view.
import { useEffect, useRef } from "react";
import { ScrollView, View, type ScrollViewInstance } from "react-native";
import Chip from "@/components/Chip";
import type { BagClub } from "@/services/bag";
import { clubById } from "@/services/clubs";
import { useTheme } from "@/theme";

type ClubPickerProps = {
  /** The golfer's bag; the putter is left out (it's used on the green automatically) */
  clubs: BagClub[];
  /** Club id of the selected chip */
  selected: string | undefined;
  onPick: (clubId: string) => void;
};

export default function ClubPicker({ clubs, selected, onPick }: ClubPickerProps) {
  const { space } = useTheme();
  const row = useRef<ScrollViewInstance>(null);
  // Where each chip starts in the row, so it can be scrolled to
  const chipX = useRef<Record<string, number>>({});

  // Keep the selected chip in view as the caddie's suggestion changes
  useEffect(() => {
    const x = selected ? chipX.current[selected] : undefined;
    if (x != null) row.current?.scrollTo({ x: Math.max(0, x - 16), animated: true });
  }, [selected]);

  return (
    <ScrollView
      ref={row}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: space(1) }}
    >
      {clubs
        .filter((c) => c.clubId !== "putter")
        .map((c) => {
          const club = clubById(c.clubId);
          if (!club) return null;
          const isSelected = c.clubId === selected;
          return (
            <View
              key={c.clubId}
              onLayout={(e) => {
                chipX.current[c.clubId] = e.nativeEvent.layout.x;
                if (isSelected) {
                  row.current?.scrollTo({
                    x: Math.max(0, e.nativeEvent.layout.x - 16),
                    animated: false,
                  });
                }
              }}
            >
              <Chip
                label={club.name}
                selected={isSelected}
                onPress={() => onPick(c.clubId)}
                accessibilityLabel={`Hitting ${club.name}${isSelected ? ", selected" : ""}`}
              />
            </View>
          );
        })}
    </ScrollView>
  );
}
