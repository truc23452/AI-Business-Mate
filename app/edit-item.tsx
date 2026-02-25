import React, { useState, useEffect, useCallback } from "react";
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Platform,
  useColorScheme,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { useThemeColors } from "@/constants/colors";
import { useRoute } from "@/lib/route-context";
import AddressPicker from "@/components/AddressPicker";
import { geocodeAddress } from "@/lib/geocoding";
import MapLocationPicker from "@/components/MapLocationPicker";

function formatFeeDisplay(fee: number): string {
  if (fee >= 1000000) return (fee / 1000000).toFixed(1).replace(/\.0$/, "") + "tr";
  if (fee >= 1000) return (fee / 1000).toFixed(0) + "k";
  return fee.toString();
}

export default function EditItemScreen() {
  const colorScheme = useColorScheme();
  const colors = useThemeColors(colorScheme);
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { items, updateItem, deleteItem } = useRoute();
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const item = items.find((i) => i.id === id);

  const [name, setName] = useState("");
  const [recipientOrSeat, setRecipientOrSeat] = useState("");
  const [phoneSender, setPhoneSender] = useState("");
  const [phone, setPhone] = useState("");
  const [fee, setFee] = useState("");
  const [pickupAddress, setPickupAddress] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [alertEnabled, setAlertEnabled] = useState(true);
  const [alertRadius, setAlertRadius] = useState(2);
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [mapPickerVisible, setMapPickerVisible] = useState(false);
  const [activeLocationType, setActiveLocationType] = useState<"pickup" | "delivery">("delivery");
  const [pickupLat, setPickupLat] = useState("");
  const [pickupLon, setPickupLon] = useState("");
  const [deliveryLat, setDeliveryLat] = useState("");
  const [deliveryLon, setDeliveryLon] = useState("");

  useEffect(() => {
    if (!item) {
      return;
    }
    setName(item.name);
    setRecipientOrSeat(item.recipientOrSeat);
    setPhoneSender(item.phoneSender || "");
    setPhone(item.phone);
    setFee(formatFeeDisplay(item.fee));
    setPickupAddress(item.pickupAddress || "");
    setDeliveryAddress(item.deliveryAddress || "");
    setNotes(item.notes);
    setAlertEnabled(item.alertEnabled);
    setAlertRadius(item.alertRadius);
    if (typeof item.pickupLatitude === "number") {
      setPickupLat(item.pickupLatitude.toString());
    }
    if (typeof item.pickupLongitude === "number") {
      setPickupLon(item.pickupLongitude.toString());
    }
    if (typeof item.latitude === "number") {
      const latStr = item.latitude.toString();
      setLatitude(latStr);
      setDeliveryLat(latStr);
    }
    if (typeof item.longitude === "number") {
      const lonStr = item.longitude.toString();
      setLongitude(lonStr);
      setDeliveryLon(lonStr);
    }
  }, [item]);

  useEffect(() => {
    const t = setTimeout(async () => {
      const q = deliveryAddress.trim();
      if (!q) return;
      const geo = await geocodeAddress(q);
      if (geo) {
        setLatitude(geo.latitude.toFixed(6));
        setLongitude(geo.longitude.toFixed(6));
        setDeliveryLat(geo.latitude.toFixed(6));
        setDeliveryLon(geo.longitude.toFixed(6));
      }
    }, 500);
    return () => clearTimeout(t);
  }, [deliveryAddress]);

  useEffect(() => {
    const t = setTimeout(async () => {
      const q = pickupAddress.trim();
      if (!q) return;
      const geo = await geocodeAddress(q);
      if (geo) {
        setPickupLat(geo.latitude.toFixed(6));
        setPickupLon(geo.longitude.toFixed(6));
      }
    }, 500);
    return () => clearTimeout(t);
  }, [pickupAddress]);

  const parseFee = (raw: string): number => {
    const cleaned = raw.replace(/[^0-9.]/g, "");
    const num = parseFloat(cleaned);
    if (isNaN(num)) return 0;
    if (raw.toLowerCase().includes("tr")) return num * 1000000;
    if (raw.toLowerCase().includes("k") || num < 1000) return num * 1000;
    return num;
  };

  const handleSave = useCallback(async () => {
    if (!name.trim() || !id) return;

    let lat = latitude.trim() ? parseFloat(latitude.trim()) : undefined;
    let lon = longitude.trim() ? parseFloat(longitude.trim()) : undefined;

    if ((lat === undefined || Number.isNaN(lat) || lon === undefined || Number.isNaN(lon)) && deliveryAddress.trim()) {
      const geo = await geocodeAddress(deliveryAddress.trim());
      if (geo) {
        lat = geo.latitude;
        lon = geo.longitude;
      }
    }

    updateItem(id, {
      name: name.trim(),
      recipientOrSeat: recipientOrSeat.trim(),
      phoneSender: phoneSender.trim(),
      phone: phone.trim(),
      fee: parseFee(fee),
      pickupAddress: pickupAddress.trim(),
      deliveryAddress: deliveryAddress.trim(),
      notes: notes.trim(),
      alertEnabled,
      alertRadius,
      pickupLatitude: pickupLat.trim() ? parseFloat(pickupLat.trim()) : undefined,
      pickupLongitude: pickupLon.trim() ? parseFloat(pickupLon.trim()) : undefined,
      latitude: lat,
      longitude: lon,
    });

    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    router.back();
  }, [id, name, recipientOrSeat, phoneSender, phone, fee, pickupAddress, deliveryAddress, notes, alertEnabled, alertRadius, latitude, longitude, pickupLat, pickupLon, updateItem]);

  const handleDelete = useCallback(() => {
    if (!id) return;
    if (Platform.OS === "web") {
      deleteItem(id);
      router.back();
      return;
    }
    Alert.alert("Xoa muc nay?", "Ban co chac muon xoa?", [
      { text: "Huy", style: "cancel" },
      {
        text: "Xoa",
        style: "destructive",
        onPress: () => {
          deleteItem(id);
          router.back();
        },
      },
    ]);
  }, [id, deleteItem]);

  if (!item) {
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
          <Text style={[styles.headerTitle, { color: colors.text }]}>Khong tim thay</Text>
          <View style={{ width: 24 }} />
        </View>
      </View>
    );
  }

  const isCargo = item.type === "cargo";
  const radiusOptions = [1, 2, 5, 10];

  const inputStyle = (multiline?: boolean) => [
    styles.input,
    {
      backgroundColor: colors.inputBg,
      borderColor: colors.inputBorder,
      color: colors.text,
    },
    multiline && styles.inputMultiline,
  ];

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
        <Text style={[styles.headerTitle, { color: colors.text }]}>Chinh sua</Text>
        <Pressable onPress={handleDelete} hitSlop={12}>
          <Ionicons name="trash-outline" size={22} color={colors.danger} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[styles.form, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.typeBadge, { backgroundColor: isCargo ? colors.cargoLight : colors.passengerLight }]}>
          <MaterialCommunityIcons
            name={isCargo ? "package-variant" : "seat-passenger"}
            size={18}
            color={isCargo ? colors.cargo : colors.passenger}
          />
          <Text style={{ color: isCargo ? colors.cargo : colors.passenger, fontFamily: "Inter_600SemiBold", fontSize: 14 }}>
            {isCargo ? "Hang hoa" : "Hanh khach"}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            {isCargo ? "Ten hang" : "Ten khach"}
          </Text>
          <TextInput style={inputStyle()} value={name} onChangeText={setName} placeholderTextColor={colors.textTertiary} />
        </View>

        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            {isCargo ? "Nguoi nhan" : "So ghe"}
          </Text>
          <TextInput style={inputStyle()} value={recipientOrSeat} onChangeText={setRecipientOrSeat} placeholderTextColor={colors.textTertiary} />
        </View>

        {isCargo ? (
          <View style={styles.row}>
            <View style={[styles.section, { flex: 1 }]}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>SDT nguoi gui</Text>
              <TextInput style={inputStyle()} value={phoneSender} onChangeText={setPhoneSender} keyboardType="phone-pad" placeholderTextColor={colors.textTertiary} />
            </View>
            <View style={[styles.section, { flex: 1 }]}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>SDT nguoi nhan</Text>
              <TextInput style={inputStyle()} value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholderTextColor={colors.textTertiary} />
            </View>
          </View>
        ) : (
          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>So dien thoai</Text>
            <TextInput style={inputStyle()} value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholderTextColor={colors.textTertiary} />
          </View>
        )}

        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Cuoc phi</Text>
          <TextInput style={inputStyle()} value={fee} onChangeText={setFee} keyboardType="numeric" placeholderTextColor={colors.textTertiary} />
        </View>

        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            Dia chi nhan
          </Text>
          <AddressPicker
            value={pickupAddress}
            onChangeText={setPickupAddress}
            placeholder={isCargo ? "Noi gui hang" : "Diem don khach"}
          />
        </View>

        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            Dia chi giao
          </Text>
          <AddressPicker
            value={deliveryAddress}
            onChangeText={setDeliveryAddress}
            placeholder={isCargo ? "Noi giao hang" : "Diem tra khach"}
          />
        </View>

        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            Toa do diem canh bao (lat, lon)
          </Text>
          <View style={styles.locationTypeRow}>
            <Pressable
              onPress={() => setActiveLocationType("pickup")}
              style={[
                styles.locationTypeChip,
                {
                  backgroundColor:
                    activeLocationType === "pickup" ? colors.accent : colors.inputBg,
                  borderColor:
                    activeLocationType === "pickup" ? colors.accent : colors.inputBorder,
                },
              ]}
            >
              <Text
                style={[
                  styles.locationTypeText,
                  { color: activeLocationType === "pickup" ? "#fff" : colors.textSecondary },
                ]}
              >
                Dia chi nhan
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setActiveLocationType("delivery")}
              style={[
                styles.locationTypeChip,
                {
                  backgroundColor:
                    activeLocationType === "delivery" ? colors.accent : colors.inputBg,
                  borderColor:
                    activeLocationType === "delivery" ? colors.accent : colors.inputBorder,
                },
              ]}
            >
              <Text
                style={[
                  styles.locationTypeText,
                  {
                    color:
                      activeLocationType === "delivery" ? "#fff" : colors.textSecondary,
                  },
                ]}
              >
                Dia chi giao
              </Text>
            </Pressable>
          </View>
          <Text style={[styles.locationTypeHint, { color: colors.textSecondary }]}>
            Dang chon tren ban do cho:{" "}
            {activeLocationType === "pickup" ? "Dia chi nhan" : "Dia chi giao"}
          </Text>
          <View style={styles.row}>
            <View style={[styles.section, { flex: 1, marginBottom: 0 }]}>
              <TextInput
                style={inputStyle()}
                value={latitude}
                onChangeText={setLatitude}
                placeholderTextColor={colors.textTertiary}
                keyboardType="numeric"
              />
            </View>
            <View style={[styles.section, { flex: 1, marginBottom: 0 }]}>
              <TextInput
                style={inputStyle()}
                value={longitude}
                onChangeText={setLongitude}
                placeholderTextColor={colors.textTertiary}
                keyboardType="numeric"
              />
            </View>
          </View>
          <Pressable
            onPress={() => setMapPickerVisible(true)}
            style={({ pressed }) => [
              styles.saveBtn,
              {
                backgroundColor: colors.card,
                opacity: pressed ? 0.9 : 1,
                borderWidth: 1,
                borderColor: colors.inputBorder,
              },
            ]}
          >
            <Ionicons name="map-outline" size={18} color={colors.accent} />
            <Text style={[styles.saveBtnText, { color: colors.textSecondary }]}>
              Chon tren ban do
            </Text>
          </Pressable>
        </View>

        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Ghi chu</Text>
          <TextInput style={inputStyle(true)} value={notes} onChangeText={setNotes} multiline numberOfLines={3} placeholderTextColor={colors.textTertiary} />
        </View>

        <View style={[styles.alertSection, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={styles.alertHeader}>
            <Ionicons name="notifications-outline" size={20} color={colors.warning} />
            <Text style={[styles.alertTitle, { color: colors.text }]}>Canh bao vi tri</Text>
          </View>
          <View style={styles.radiusRow}>
            {radiusOptions.map((r) => (
              <Pressable
                key={r}
                onPress={() => setAlertRadius(r)}
                style={[
                  styles.radiusBtn,
                  {
                    backgroundColor: alertRadius === r ? colors.accent : colors.inputBg,
                    borderColor: alertRadius === r ? colors.accent : colors.inputBorder,
                  },
                ]}
              >
                <Text style={[styles.radiusText, { color: alertRadius === r ? "#fff" : colors.textSecondary }]}>
                  {r}km
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <Pressable
          onPress={handleSave}
          style={({ pressed }) => [
            styles.saveBtn,
            {
              backgroundColor: colors.accent,
              opacity: pressed ? 0.9 : 1,
              transform: [{ scale: pressed ? 0.98 : 1 }],
            },
          ]}
        >
          <Ionicons name="checkmark-circle-outline" size={22} color="#fff" />
          <Text style={styles.saveBtnText}>Luu thay doi</Text>
        </Pressable>
      </ScrollView>
      <MapLocationPicker
        visible={mapPickerVisible}
        onClose={() => setMapPickerVisible(false)}
        locationType={activeLocationType}
        initialLatitude={
          activeLocationType === "pickup"
            ? pickupLat.trim()
              ? parseFloat(pickupLat)
              : undefined
            : deliveryLat.trim()
            ? parseFloat(deliveryLat)
            : undefined
        }
        initialLongitude={
          activeLocationType === "pickup"
            ? pickupLon.trim()
              ? parseFloat(pickupLon)
              : undefined
            : deliveryLon.trim()
            ? parseFloat(deliveryLon)
            : undefined
        }
        onSelect={(lat, lon) => {
          const latStr = lat.toFixed(6);
          const lonStr = lon.toFixed(6);
          if (activeLocationType === "pickup") {
            setPickupLat(latStr);
            setPickupLon(lonStr);
          } else {
            setDeliveryLat(latStr);
            setDeliveryLon(lonStr);
            setLatitude(latStr);
            setLongitude(lonStr);
          }
          setMapPickerVisible(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    paddingBottom: 12,
    paddingHorizontal: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
  },
  form: {
    padding: 16,
    gap: 4,
  },
  typeBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
    marginBottom: 12,
  },
  section: {
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 6,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
  },
  inputMultiline: {
    minHeight: 80,
    textAlignVertical: "top",
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  alertSection: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
    gap: 12,
  },
  alertHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  alertTitle: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  radiusRow: {
    flexDirection: "row",
    gap: 10,
  },
  radiusBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
  },
  radiusText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    borderRadius: 14,
    gap: 8,
  },
  saveBtnText: {
    color: "#fff",
    fontSize: 17,
    fontFamily: "Inter_700Bold",
  },
  locationTypeRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 6,
    marginBottom: 4,
  },
  locationTypeChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  locationTypeText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  locationTypeHint: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginBottom: 4,
  },
});
