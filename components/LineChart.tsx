// LineChart.tsx — one-series line chart drawn with plain Views (no chart library needed).
// 2px line, 10px markers, recessive grid. Tap a point to see its value; the latest is shown first.
import { useState } from "react";
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { useTheme } from "../theme";

export type ChartPoint = {
  value: number;
  /** Shown in the tooltip and read by screen readers, e.g. "Oct 25" */
  label: string;
};

type Props = {
  /** Oldest first */
  points: ChartPoint[];
  formatValue?: (value: number) => string;
  /** Under the left and right ends of the x axis */
  startLabel?: string;
  endLabel?: string;
  height?: number;
};

const Y_AXIS = 32;
const PAD_RIGHT = 8;
const PAD_TOP = 44; // room for the tooltip above the highest point
const PAD_BOTTOM = 8;
const MARKER = 10;
const TOOLTIP_WIDTH = 96;

/** Round axis ticks (e.g. 85, 90, 95) covering min..max with about three lines */
function niceTicks(min: number, max: number) {
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const rough = (max - min) / 2;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * magnitude).find((s) => s >= rough) ?? 10 * magnitude;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = lo; v <= hi + step / 1000; v += step) ticks.push(Math.round(v * 1000) / 1000);
  return { lo, hi, ticks };
}

export default function LineChart({
  points,
  formatValue = String,
  startLabel,
  endLabel,
  height = 200,
}: Props) {
  const { colors, type, radius } = useTheme();
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const selected = picked !== null && picked < points.length ? picked : points.length - 1;

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  const values = points.map((p) => p.value);
  const { lo, hi, ticks } = niceTicks(Math.min(...values), Math.max(...values));
  const plotW = Math.max(0, width - Y_AXIS - PAD_RIGHT);
  const plotH = height - PAD_TOP - PAD_BOTTOM;
  const x = (i: number) =>
    Y_AXIS + (points.length === 1 ? plotW / 2 : (i * plotW) / (points.length - 1));
  const y = (v: number) => PAD_TOP + plotH - ((v - lo) / (hi - lo)) * plotH;
  const slot = points.length > 1 ? plotW / (points.length - 1) : plotW;

  const sel = points[selected];
  const tipLeft = sel
    ? Math.min(Math.max(x(selected) - TOOLTIP_WIDTH / 2, 0), width - TOOLTIP_WIDTH)
    : 0;

  return (
    <View>
      <View onLayout={onLayout} style={{ height }}>
        {width > 0 && points.length > 0 && (
          <>
            {/* Grid and y-axis labels */}
            {ticks.map((t) => (
              <View key={t} pointerEvents="none">
                <Text
                  style={[
                    type.caption,
                    { position: "absolute", left: 0, top: y(t) - 9, color: colors.muted },
                  ]}
                >
                  {formatValue(t)}
                </Text>
                <View
                  style={{
                    position: "absolute",
                    left: Y_AXIS,
                    top: y(t),
                    width: plotW,
                    height: StyleSheet.hairlineWidth,
                    backgroundColor: colors.border,
                  }}
                />
              </View>
            ))}

            {/* Crosshair at the selected point */}
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                left: x(selected),
                top: y(sel.value),
                width: 1,
                height: PAD_TOP + plotH - y(sel.value),
                backgroundColor: colors.border,
              }}
            />

            {/* Line: one rotated 2px bar per segment */}
            {points.slice(1).map((p, i) => {
              const x1 = x(i);
              const y1 = y(points[i].value);
              const x2 = x(i + 1);
              const y2 = y(p.value);
              const length = Math.hypot(x2 - x1, y2 - y1);
              return (
                <View
                  key={i}
                  pointerEvents="none"
                  style={{
                    position: "absolute",
                    left: (x1 + x2) / 2 - length / 2,
                    top: (y1 + y2) / 2 - 1,
                    width: length,
                    height: 2,
                    borderRadius: 1,
                    backgroundColor: colors.primary,
                    transform: [{ rotate: `${Math.atan2(y2 - y1, x2 - x1)}rad` }],
                  }}
                />
              );
            })}

            {/* Markers: hollow, filled when selected */}
            {points.map((p, i) => (
              <View
                key={i}
                pointerEvents="none"
                style={{
                  position: "absolute",
                  left: x(i) - MARKER / 2,
                  top: y(p.value) - MARKER / 2,
                  width: MARKER,
                  height: MARKER,
                  borderRadius: MARKER / 2,
                  borderWidth: 2,
                  borderColor: colors.primary,
                  backgroundColor: i === selected ? colors.primary : colors.surface,
                }}
              />
            ))}

            {/* Tooltip */}
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                left: tipLeft,
                top: Math.max(0, y(sel.value) - 44),
                width: TOOLTIP_WIDTH,
                paddingVertical: 4,
                borderRadius: radius.sm,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: colors.surfaceRaised,
                alignItems: "center",
              }}
            >
              <Text style={[type.label, { color: colors.text }]}>{formatValue(sel.value)}</Text>
              <Text style={[type.caption, { color: colors.muted, fontSize: 11, lineHeight: 14 }]}>
                {sel.label}
              </Text>
            </View>

            {/* Tap targets: a full-height column per point, wider than the marker */}
            {points.map((p, i) => (
              <Pressable
                key={i}
                onPress={() => setPicked(i)}
                accessibilityRole="button"
                accessibilityLabel={`${p.label}: ${formatValue(p.value)}`}
                accessibilityState={{ selected: i === selected }}
                style={{
                  position: "absolute",
                  left: x(i) - Math.max(slot, 44) / 2,
                  top: 0,
                  width: Math.max(slot, 44),
                  height,
                }}
              />
            ))}
          </>
        )}
      </View>

      {(startLabel || endLabel) && (
        <View style={{ flexDirection: "row", paddingLeft: Y_AXIS, marginTop: 4 }}>
          <Text style={[type.caption, { flex: 1, color: colors.muted }]}>{startLabel}</Text>
          <Text style={[type.caption, { color: colors.muted }]}>{endLabel}</Text>
        </View>
      )}
    </View>
  );
}
