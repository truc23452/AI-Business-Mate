import React, { useState, useCallback } from "react";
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
import { useThemeColors } from "@/constants/colors";
import { useRoute } from "@/lib/route-context";
import { ItemType } from "@/lib/types";

export default function AddScreen() {
  const colorScheme = useColorScheme();
  const colors = useThemeColors(colorScheme);
  const insets = useSafeAreaInsets();
  const { addItem } = useRoute();

  const [type, setType] = useState<ItemType>("cargo");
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

  const isCargo = type === "cargo";
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const radiusOptions = [1, 2, 5, 10];

  const resetForm = useCallback(() => {
    setName("");
    setRecipientOrSeat("");
    setPhoneSender("");
    setPhone("");
    setFee("");
    setPickupAddress("");
    setDeliveryAddress("");
    setNotes("");
    setAlertEnabled(true);
    setAlertRadius(2);
  }, []);

  const parseFee = (raw: string): number => {
    const cleaned = raw.replace(/[^0-9.]/g, "");
    const num = parseFloat(cleaned);
    if (isNaN(num)) return 0;
    if (raw.toLowerCase().includes("tr")) return num * 1000000;
    if (raw.toLowerCase().includes("k") || num < 1000) return num * 1000;
    return num;
  };

  const handleSubmit = useCallback(() => {
    if (!name.trim()) {
      Alert.alert("Thieu thong tin", "Vui long nhap ten hang/khach");
      return;
    }

    const parsedFee = parseFee(fee);

    addItem({
      type,
      name: name.trim(),
      recipientOrSeat: recipientOrSeat.trim(),
      phoneSender: isCargo ? phoneSender.trim() : "",
      phone: phone.trim(),
      fee: parsedFee,
      pickupAddress: pickupAddress.trim(),
      deliveryAddress: deliveryAddress.trim(),
      notes: notes.trim(),
      alertEnabled,
      alertRadius,
    });

    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    resetForm();

    Alert.alert("Thanh cong", `Da them ${isCargo ? "hang" : "khach"} "${name.trim()}"`);
  }, [type, name, recipientOrSeat, phoneSender, phone, fee, pickupAddress, deliveryAddress, notes, alertEnabled, alertRadius, addItem, resetForm, isCargo]);

  const inputStyle = useCallback(
    (multiline?: boolean) => [
      styles.input,
      {
        backgroundColor: colors.inputBg,
        borderColor: colors.inputBorder,
        color: colors.text,
      },
      multiline && styles.inputMultiline,
    ],
    [colors]
  );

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
        <Text style={[styles.headerTitle, { color: colors.text }]}>Them moi</Text>
      </View>

      <ScrollView
        contentContainerStyle={[styles.form, { paddingBottom: Platform.OS === "web" ? 34 + 84 : 120 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.typeSelector}>
          <Pressable
            onPress={() => setType("cargo")}
            style={[
              styles.typeBtn,
              {
                backgroundColor: isCargo ? colors.cargoLight : colors.card,
                borderColor: isCargo ? colors.cargo : colors.cardBorder,
              },
            ]}
          >
            <MaterialCommunityIcons
              name="package-variant"
              size={28}
              color={isCargo ? colors.cargo : colors.textTertiary}
            />
            <Text
              style={[
                styles.typeBtnText,
                { color: isCargo ? colors.cargo : colors.textSecondary },
              ]}
            >
              Hang hoa
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setType("passenger")}
            style={[
              styles.typeBtn,
              {
                backgroundColor: !isCargo ? colors.passengerLight : colors.card,
                borderColor: !isCargo ? colors.passenger : colors.cardBorder,
              },
            ]}
          >
            <MaterialCommunityIcons
              name="seat-passenger"
              size={28}
              color={!isCargo ? colors.passenger : colors.textTertiary}
            />
            <Text
              style={[
                styles.typeBtnText,
                { color: !isCargo ? colors.passenger : colors.textSecondary },
              ]}
            >
              Hanh khach
            </Text>
          </Pressable>
        </View>

        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            {isCargo ? "Ten hang" : "Ten khach"} *
          </Text>
          <TextInput
            style={inputStyle()}
            value={name}
            onChangeText={setName}
            placeholder={isCargo ? "VD: Gao, Phan bon..." : "VD: Nguyen Van A"}
            placeholderTextColor={colors.textTertiary}
          />
        </View>

        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            {isCargo ? "Nguoi nhan" : "So ghe"}
          </Text>
          <TextInput
            style={inputStyle()}
            value={recipientOrSeat}
            onChangeText={setRecipientOrSeat}
            placeholder={isCargo ? "Ten nguoi nhan hang" : "VD: 12A"}
            placeholderTextColor={colors.textTertiary}
          />
        </View>

        {isCargo ? (
          <View style={styles.row}>
            <View style={[styles.section, { flex: 1 }]}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>SDT nguoi gui</Text>
              <TextInput
                style={inputStyle()}
                value={phoneSender}
                onChangeText={setPhoneSender}
                placeholder="0912345678"
                placeholderTextColor={colors.textTertiary}
                keyboardType="phone-pad"
              />
            </View>
            <View style={[styles.section, { flex: 1 }]}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>SDT nguoi nhan</Text>
              <TextInput
                style={inputStyle()}
                value={phone}
                onChangeText={setPhone}
                placeholder="0987654321"
                placeholderTextColor={colors.textTertiary}
                keyboardType="phone-pad"
              />
            </View>
          </View>
        ) : (
          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>So dien thoai</Text>
            <TextInput
              style={inputStyle()}
              value={phone}
              onChangeText={setPhone}
              placeholder="0912345678"
              placeholderTextColor={colors.textTertiary}
              keyboardType="phone-pad"
            />
          </View>
        )}

        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Cuoc phi</Text>
          <TextInput
            style={inputStyle()}
            value={fee}
            onChangeText={setFee}
            placeholder="VD: 150k, 1.5tr"
            placeholderTextColor={colors.textTertiary}
            keyboardType="numeric"
          />
        </View>

        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            <Ionicons name="arrow-up-circle-outline" size={13} color={colors.cargo} /> Dia chi nhan
          </Text>
          <TextInput
            style={inputStyle()}
            value={pickupAddress}
            onChangeText={setPickupAddress}
            placeholder={isCargo ? "Noi gui hang" : "Diem don khach"}
            placeholderTextColor={colors.textTertiary}
          />
        </View>

        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            <Ionicons name="arrow-down-circle-outline" size={13} color={colors.accent} /> Dia chi giao
          </Text>
          <TextInput
            style={inputStyle()}
            value={deliveryAddress}
            onChangeText={setDeliveryAddress}
            placeholder={isCargo ? "Noi giao hang" : "Diem tra khach"}
            placeholderTextColor={colors.textTertiary}
          />
        </View>

        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Ghi chu</Text>
          <TextInput
            style={inputStyle(true)}
            value={notes}
            onChangeText={setNotes}
            placeholder="Ghi chu them..."
            placeholderTextColor={colors.textTertiary}
            multiline
            numberOfLines={3}
          />
        </View>

        <View style={[styles.alertSection, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={styles.alertHeader}>
            <Ionicons name="notifications-outline" size={20} color={colors.warning} />
            <Text style={[styles.alertTitle, { color: colors.text }]}>Canh bao theo vi tri</Text>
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
                <Text
                  style={[
                    styles.radiusText,
                    { color: alertRadius === r ? "#fff" : colors.textSecondary },
                  ]}
                >
                  {r}km
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <Pressable
          onPress={handleSubmit}
          style={({ pressed }) => [
            styles.submitBtn,
            {
              backgroundColor: colors.accent,
              opacity: pressed ? 0.9 : 1,
              transform: [{ scale: pressed ? 0.98 : 1 }],
            },
          ]}
        >
          <Ionicons name="add-circle-outline" size={22} color="#fff" />
          <Text style={styles.submitText}>Them {isCargo ? "hang" : "khach"}</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    borderBottomWidth: 1,
    paddingBottom: 12,
    paddingHorizontal: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
  },
  form: {
    padding: 16,
    gap: 4,
  },
  typeSelector: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  typeBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 20,
    borderRadius: 14,
    borderWidth: 2,
    gap: 8,
  },
  typeBtnText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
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
  submitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    borderRadius: 14,
    gap: 8,
  },
  submitText: {
    color: "#fff",
    fontSize: 17,
    fontFamily: "Inter_700Bold",
  },
});
