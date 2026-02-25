import React, { useEffect, useState } from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  useColorScheme,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useThemeColors } from "@/constants/colors";

// Avoid importing react-native-maps on web to prevent bundling errors
const isNative = Platform.OS === "ios" || Platform.OS === "android";
let MapView: any;
let Marker: any;
if (isNative) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const RNMaps = require("react-native-maps");
  MapView = RNMaps.default;
  Marker = RNMaps.Marker;
}

type MapRegion = {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
};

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
  onSelect,
  initialLatitude,
  initialLongitude,
  locationType = "alert",
}: MapLocationPickerProps) {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const colors = useThemeColors(colorScheme);

  const typeLabel =
    locationType === "pickup"
      ? "Diem nhan"
      : locationType === "delivery"
      ? "Diem giao"
      : "Diem canh bao";

  const fallbackLat = 21.027763;
  const fallbackLng = 105.83416;

  const [region, setRegion] = useState<MapRegion>({
    latitude: initialLatitude ?? fallbackLat,
    longitude: initialLongitude ?? fallbackLng,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  });

  const [selected, setSelected] = useState<{
    latitude: number;
    longitude: number;
  } | null>(
    initialLatitude !== undefined && initialLongitude !== undefined
      ? { latitude: initialLatitude, longitude: initialLongitude }
      : null
  );

  useEffect(() => {
    if (
      initialLatitude === undefined ||
      initialLongitude === undefined
    ) {
      return;
    }
    setRegion((prev) => ({
      ...prev,
      latitude: initialLatitude,
      longitude: initialLongitude,
    }));
    setSelected({
      latitude: initialLatitude,
      longitude: initialLongitude,
    });
  }, [initialLatitude, initialLongitude]);

  const handleConfirm = () => {
    if (!selected) {
      return;
    }
    onSelect(selected.latitude, selected.longitude);
  };

  if (!visible) {
    return null;
  }

  if (Platform.OS === "web") {
    return (
      <Modal transparent animationType="fade" visible={visible}>
        <View style={styles.overlay}>
          <View
            style={[
              styles.panel,
              { backgroundColor: colors.card, borderColor: colors.cardBorder },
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

  return (
    <Modal transparent animationType="slide" visible={visible}>
      <View style={styles.overlay}>
        <View
          style={[
            styles.container,
            {
              paddingTop: insets.top + 8,
              backgroundColor: colors.background,
            },
          ]}
        >
          <View
            style={[
              styles.header,
              { borderBottomColor: colors.cardBorder },
            ]}
          >
            <Pressable onPress={onClose} hitSlop={12}>
              <Ionicons name="close" size={24} color={colors.text} />
            </Pressable>
            <Text style={[styles.title, { color: colors.text }]}>
              Chon {typeLabel.toLowerCase()}
            </Text>
            <View style={{ width: 24 }} />
          </View>
          <View style={styles.mapContainer}>
            <MapView
              style={styles.map}
              region={region}
              onRegionChangeComplete={setRegion}
              onPress={(e: any) => {
                const coord = e.nativeEvent.coordinate;
                setSelected({
                  latitude: coord.latitude,
                  longitude: coord.longitude,
                });
                setRegion((prev) => ({
                  ...prev,
                  latitude: coord.latitude,
                  longitude: coord.longitude,
                }));
              }}
            >
              {selected && (
                <Marker
                  coordinate={{
                    latitude: selected.latitude,
                    longitude: selected.longitude,
                  }}
                />
              )}
            </MapView>
          </View>
          <View
            style={[
              styles.footer,
              {
                borderTopColor: colors.cardBorder,
                backgroundColor: colors.card,
              },
            ]}
          >
            <Text
              style={[
                styles.locationTypeHint,
                { color: colors.textSecondary },
              ]}
            >
              Dang chon cho:{" "}
              {locationType === "pickup"
                ? "Dia chi nhan"
                : locationType === "delivery"
                ? "Dia chi giao"
                : "Diem canh bao"}
            </Text>
            <View style={styles.coords}>
              <Text style={[styles.coordLabel, { color: colors.textSecondary }]}>
                Lat:
              </Text>
              <Text style={[styles.coordValue, { color: colors.text }]}>
                {selected ? selected.latitude.toFixed(6) : "-"}
              </Text>
              <Text style={[styles.coordLabel, { color: colors.textSecondary }]}>
                Lon:
              </Text>
              <Text style={[styles.coordValue, { color: colors.text }]}>
                {selected ? selected.longitude.toFixed(6) : "-"}
              </Text>
            </View>
            <Pressable
              onPress={handleConfirm}
              disabled={!selected}
              style={({ pressed }) => [
                styles.button,
                {
                  backgroundColor: selected ? colors.accent : colors.inputBg,
                  opacity: pressed ? 0.9 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.buttonText,
                  { color: selected ? "#fff" : colors.textSecondary },
                ]}
              >
                Xac nhan
              </Text>
            </Pressable>
          </View>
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
  container: {
    flex: 1,
    alignSelf: "stretch",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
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
  mapContainer: {
    flex: 1,
    marginTop: 8,
  },
  map: {
    flex: 1,
  },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  locationTypeHint: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginBottom: 4,
  },
  coords: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    gap: 4,
  },
  coordLabel: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  coordValue: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    marginRight: 8,
  },
  button: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 12,
  },
  buttonText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
  panel: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    width: "80%",
  },
});
