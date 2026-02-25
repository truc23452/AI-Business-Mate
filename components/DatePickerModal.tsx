import React, { useCallback, useMemo, useState } from "react";
import { Modal, View, Text, Pressable, Platform, useColorScheme } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useThemeColors } from "@/constants/colors";

function toISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function endOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

function addMonths(date: Date, delta: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + delta, 1);
}

export default function DatePickerModal({
  visible,
  initialDateISO,
  onClose,
  onSelect,
}: {
  visible: boolean;
  initialDateISO: string;
  onClose: () => void;
  onSelect: (dateISO: string) => void;
}) {
  const colorScheme = useColorScheme();
  const colors = useThemeColors(colorScheme);
  const insets = useSafeAreaInsets();
  const [viewDate, setViewDate] = useState<Date>(new Date(initialDateISO));
  const selectedISO = initialDateISO;
  const todayISO = toISO(new Date());

  const monthLabel = useMemo(() => {
    const d = viewDate;
    const label = d.toLocaleDateString("vi-VN", { month: "long", year: "numeric" });
    return label.charAt(0).toUpperCase() + label.slice(1);
  }, [viewDate]);

  const days = useMemo(() => {
    const start = startOfMonth(viewDate);
    const end = endOfMonth(viewDate);
    const startDay = (start.getDay() + 6) % 7;
    const total = end.getDate();
    const cells: {
      iso: string;
      label: string;
      inMonth: boolean;
      isToday: boolean;
      isSelected: boolean;
    }[] = [];
    for (let i = 0; i < startDay; i++) {
      const d = new Date(start);
      d.setDate(d.getDate() - (startDay - i));
      const iso = toISO(d);
      cells.push({
        iso,
        label: String(d.getDate()),
        inMonth: false,
        isToday: iso === todayISO,
        isSelected: iso === selectedISO,
      });
    }
    for (let i = 1; i <= total; i++) {
      const d = new Date(start);
      d.setDate(i);
      const iso = toISO(d);
      cells.push({
        iso,
        label: String(i),
        inMonth: true,
        isToday: iso === todayISO,
        isSelected: iso === selectedISO,
      });
    }
    while (cells.length % 7 !== 0) {
      const last = new Date(cells[cells.length - 1].iso);
      last.setDate(last.getDate() + 1);
      const iso = toISO(last);
      cells.push({
        iso,
        label: String(last.getDate()),
        inMonth: false,
        isToday: iso === todayISO,
        isSelected: iso === selectedISO,
      });
    }
    if (cells.length < 42) {
      const count = 42 - cells.length;
      for (let i = 0; i < count; i++) {
        const last = new Date(cells[cells.length - 1].iso);
        last.setDate(last.getDate() + 1);
        const iso = toISO(last);
        cells.push({
          iso,
          label: String(last.getDate()),
          inMonth: false,
          isToday: iso === todayISO,
          isSelected: iso === selectedISO,
        });
      }
    }
    return cells;
  }, [viewDate, selectedISO, todayISO]);

  const weekLabels = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

  const prevMonth = useCallback(() => {
    setViewDate((d) => addMonths(d, -1));
  }, []);
  const nextMonth = useCallback(() => {
    setViewDate((d) => addMonths(d, 1));
  }, []);

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(0,0,0,0.25)",
          justifyContent: "flex-end",
        }}
      >
        <View
          style={{
            backgroundColor: colors.card,
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
            borderColor: colors.cardBorder,
            borderWidth: 1,
            paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 16),
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingHorizontal: 16,
              paddingVertical: 12,
            }}
          >
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={20} color={colors.text} />
            </Pressable>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Pressable onPress={prevMonth} hitSlop={8}>
                <Ionicons name="chevron-back" size={20} color={colors.text} />
              </Pressable>
              <Text
                style={{
                  color: colors.text,
                  fontSize: 16,
                  fontFamily: "Inter_600SemiBold",
                }}
              >
                {monthLabel}
              </Text>
              <Pressable onPress={nextMonth} hitSlop={8}>
                <Ionicons name="chevron-forward" size={20} color={colors.text} />
              </Pressable>
            </View>
            <View style={{ width: 20 }} />
          </View>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              paddingHorizontal: 16,
              paddingBottom: 8,
            }}
          >
            {weekLabels.map((w) => (
              <Text
                key={w}
                style={{
                  width: "14.28%",
                  textAlign: "center",
                  color: colors.textSecondary,
                  fontSize: 12,
                  fontFamily: "Inter_500Medium",
                }}
              >
                {w}
              </Text>
            ))}
          </View>
          <View style={{ paddingHorizontal: 8, gap: 8 }}>
            {Array.from({ length: 6 }).map((_, rowIdx) => {
              const row = days.slice(rowIdx * 7, rowIdx * 7 + 7);
              return (
                <View key={rowIdx} style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  {row.map((cell) => {
                    const bg = cell.isSelected
                      ? colors.accent
                      : cell.isToday
                      ? colors.accentLight
                      : colors.card;
                    const border = cell.inMonth ? colors.cardBorder : colors.divider;
                    const textColor = cell.inMonth ? colors.text : colors.textTertiary;
                    return (
                      <Pressable
                        key={cell.iso}
                        onPress={() => {
                          if (cell.inMonth) onSelect(cell.iso);
                        }}
                        style={{
                          width: "14.28%",
                          paddingVertical: 12,
                          borderRadius: 10,
                          backgroundColor: bg,
                          borderWidth: 1,
                          borderColor: border,
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Text
                          style={{
                            color: cell.isSelected ? "#fff" : textColor,
                            fontSize: 14,
                            fontFamily: "Inter_500Medium",
                          }}
                        >
                          {cell.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}
