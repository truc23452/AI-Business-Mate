import React, { useEffect, useState, useCallback } from "react";
import { StyleSheet, View, Text, TextInput, Pressable, ScrollView, Platform, useColorScheme, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useThemeColors } from "@/constants/colors";
import { geocodeAddress } from "@/lib/geocoding";
import { loadSavedLocations, upsertSavedLocation, deleteSavedLocation } from "@/lib/storage";
import { SavedLocation } from "@/lib/types";
import { router } from "expo-router";

export default function SavedLocationsScreen() {
  const colorScheme = useColorScheme();
  const colors = useThemeColors(colorScheme);
  const insets = useSafeAreaInsets();

  const [list, setList] = useState<SavedLocation[]>([]);
  const [address, setAddress] = useState("");

  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const refresh = useCallback(async () => {
    const locs = await loadSavedLocations();
    setList(locs.sort((a, b) => b.lastUsedAt - a.lastUsedAt));
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const addFromAddress = useCallback(async () => {
    const q = address.trim();
    if (!q) return;
    const geo = await geocodeAddress(q);
    if (!geo) {
      Alert.alert("Khong tim thay", "Thu nhap dia chi chi tiet hon");
      return;
    }
    await upsertSavedLocation({ label: q, latitude: geo.latitude, longitude: geo.longitude });
    setAddress("");
    refresh();
  }, [address, refresh]);

  const handleDelete = useCallback(async (id: string) => {
    await deleteSavedLocation(id);
    refresh();
  }, [refresh]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: (insets.top || webTopInset) + 8,
            backgroundColor: colors.card,
            borderBottomColor: colors.cardBorder,
          },
        ]}
      >
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1, alignItems: "center" }}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Dia diem thuong dung</Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
            Luu tru cac diem don/tra hay dung
          </Text>
        </View>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}>
        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Nhap dia chi</Text>
          <View style={[styles.row, { gap: 8 }]}>
            <TextInput
              style={[
                styles.input,
                { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text },
              ]}
              value={address}
              onChangeText={setAddress}
              placeholder="VD: Phuong X, Quan Y, Tinh Z"
              placeholderTextColor={colors.textTertiary}
            />
            <Pressable
              onPress={addFromAddress}
              style={({ pressed }) => [
                styles.addBtn,
                { backgroundColor: colors.accent, opacity: pressed ? 0.9 : 1 },
              ]}
            >
              <Ionicons name="add" size={18} color="#fff" />
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Danh sach</Text>
          <View style={{ gap: 10 }}>
            {list.length === 0 ? (
              <Text style={{ color: colors.textTertiary }}>Chua co dia diem</Text>
            ) : (
              list.map((loc) => (
                <View
                  key={loc.id}
                  style={[
                    styles.item,
                    { backgroundColor: colors.card, borderColor: colors.cardBorder },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.itemTitle, { color: colors.text }]} numberOfLines={1}>
                      {loc.label}
                    </Text>
                    <Text style={[styles.itemSubtitle, { color: colors.textSecondary }]}>
                      {loc.latitude.toFixed(6)}, {loc.longitude.toFixed(6)} • {new Date(loc.lastUsedAt).toLocaleDateString("vi-VN")}
                    </Text>
                  </View>
                  <Pressable onPress={() => handleDelete(loc.id)} hitSlop={8}>
                    <Ionicons name="trash-outline" size={18} color={colors.danger} />
                  </Pressable>
                </View>
              ))
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    borderBottomWidth: 1,
    paddingBottom: 12,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerTitle: { fontSize: 22, fontFamily: "Inter_700Bold" },
  headerSubtitle: { fontSize: 12, fontFamily: "Inter_400Regular" },
  content: { padding: 16, gap: 16 },
  section: { gap: 8 },
  label: { fontSize: 13, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5 },
  row: { flexDirection: "row", alignItems: "center" },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  itemTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  itemSubtitle: { fontSize: 12, fontFamily: "Inter_400Regular" },
});
