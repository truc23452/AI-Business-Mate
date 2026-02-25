import React from "react";
import { Modal, View, Text, StyleSheet, Pressable, useColorScheme } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useThemeColors } from "@/constants/colors";

type LocationType = "pickup" | "delivery" | "alert";

interface MapLocationPickerProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (latitude: number, longitude: number) => void;
  initialLatitude?: number;
  initialLongitude?: number;
  locationType?: LocationType;
}

export default function MapLocationPicker({
  visible,
  onClose,
  locationType = "alert",
}: MapLocationPickerProps) {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const colors = useThemeColors(colorScheme);

  if (!visible) return null;

  const typeLabel =
    locationType === "pickup"
      ? "Diem nhan"
      : locationType === "delivery"
      ? "Diem giao"
      : "Diem canh bao";

  return (
    <Modal transparent animationType="fade" visible={visible}>
      <View style={styles.overlay}>
        <View
          style={[
            styles.panel,
            {
              paddingTop: insets.top + 8,
              backgroundColor: colors.card,
              borderColor: colors.cardBorder,
            },
          ]}
        >
          <Text style={[styles.title, { color: colors.text }]}>
            Chon {typeLabel.toLowerCase()}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Chon tọa do tren ban do chi ho tro tren iOS/Android.
          </Text>
          <Pressable
            onPress={onClose}
            style={({ pressed }) => [
              styles.button,
              {
                backgroundColor: colors.accent,
                opacity: pressed ? 0.9 : 1,
              },
            ]}
          >
            <Text style={styles.buttonText}>Dong</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  panel: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    width: "80%",
  },
  title: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
  },
  subtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    marginTop: 8,
    textAlign: "center",
  },
  button: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 12,
  },
  buttonText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
});
