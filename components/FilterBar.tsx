import React from "react";
import { StyleSheet, View, Pressable, Text, useColorScheme } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useThemeColors } from "@/constants/colors";
import { FilterType } from "@/lib/types";

interface Props {
  filter: FilterType;
  onFilterChange: (f: FilterType) => void;
}

const filters: { key: FilterType; label: string; icon: keyof typeof MaterialCommunityIcons.glyphMap }[] = [
  { key: "all", label: "Tat ca", icon: "view-grid-outline" },
  { key: "cargo", label: "Hang", icon: "package-variant" },
  { key: "passenger", label: "Khach", icon: "seat-passenger" },
];

export default function FilterBar({ filter, onFilterChange }: Props) {
  const colorScheme = useColorScheme();
  const colors = useThemeColors(colorScheme);

  return (
    <View style={[styles.container, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
      {filters.map((f) => {
        const active = filter === f.key;
        return (
          <Pressable
            key={f.key}
            onPress={() => onFilterChange(f.key)}
            style={[
              styles.filterBtn,
              {
                backgroundColor: active ? colors.accent : "transparent",
              },
            ]}
          >
            <MaterialCommunityIcons
              name={f.icon}
              size={18}
              color={active ? "#fff" : colors.textSecondary}
            />
            <Text
              style={[
                styles.filterText,
                { color: active ? "#fff" : colors.textSecondary },
              ]}
            >
              {f.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  filterBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  filterText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
});
