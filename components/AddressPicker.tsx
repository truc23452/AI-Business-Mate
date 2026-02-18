import React, { useState, useMemo, useCallback, useRef } from "react";
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  Modal,
  Platform,
  useColorScheme,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useThemeColors } from "@/constants/colors";
import {
  getProvinces,
  getDistricts,
  getWards,
  formatAddress,
  Province,
  District,
  Ward,
} from "@/lib/vietnam-address-data";

type PickerStep = "province" | "district" | "ward";

interface AddressPickerProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  label?: string;
}

interface ListItem {
  name: string;
  code: string;
}

export default function AddressPicker({
  value,
  onChangeText,
  placeholder,
  label,
}: AddressPickerProps) {
  const colorScheme = useColorScheme();
  const colors = useThemeColors(colorScheme);
  const insets = useSafeAreaInsets();

  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState<PickerStep>("province");
  const [search, setSearch] = useState("");
  const [selectedProvince, setSelectedProvince] = useState<Province | null>(null);
  const [selectedDistrict, setSelectedDistrict] = useState<District | null>(null);
  const [detailAddress, setDetailAddress] = useState("");

  const provinces = useMemo(() => getProvinces(), []);

  const currentList = useMemo((): ListItem[] => {
    let items: ListItem[] = [];
    if (step === "province") {
      items = provinces;
    } else if (step === "district" && selectedProvince) {
      items = getDistricts(selectedProvince.code);
    } else if (step === "ward" && selectedProvince && selectedDistrict) {
      items = getWards(selectedProvince.code, selectedDistrict.code);
    }

    if (search.trim()) {
      const q = search.toLowerCase().trim();
      items = items.filter((i) => i.name.toLowerCase().includes(q));
    }
    return items;
  }, [step, selectedProvince, selectedDistrict, search, provinces]);

  const stepTitle = useMemo(() => {
    if (step === "province") return "Chon Tinh/TP";
    if (step === "district") return `Chon Quan/Huyen - ${selectedProvince?.name || ""}`;
    return `Chon Phuong/Xa - ${selectedDistrict?.name || ""}`;
  }, [step, selectedProvince, selectedDistrict]);

  const openPicker = useCallback(() => {
    setStep("province");
    setSearch("");
    setSelectedProvince(null);
    setSelectedDistrict(null);
    setDetailAddress("");
    setVisible(true);
  }, []);

  const handleSelect = useCallback(
    (item: ListItem) => {
      setSearch("");
      if (step === "province") {
        const prov = provinces.find((p) => p.code === item.code) || null;
        setSelectedProvince(prov);
        setStep("district");
      } else if (step === "district" && selectedProvince) {
        const dist =
          getDistricts(selectedProvince.code).find((d) => d.code === item.code) as District | undefined;
        if (dist) {
          setSelectedDistrict(dist);
          setStep("ward");
        }
      } else if (step === "ward" && selectedProvince && selectedDistrict) {
        const fullAddr = formatAddress(item.name, selectedDistrict.name, selectedProvince.name);
        onChangeText(fullAddr);
        setVisible(false);
      }
    },
    [step, provinces, selectedProvince, selectedDistrict, onChangeText]
  );

  const handleBack = useCallback(() => {
    setSearch("");
    if (step === "ward") {
      setSelectedDistrict(null);
      setStep("district");
    } else if (step === "district") {
      setSelectedProvince(null);
      setStep("province");
    } else {
      setVisible(false);
    }
  }, [step]);

  const handleConfirmWithDetail = useCallback(() => {
    if (!selectedProvince || !selectedDistrict) return;
    let addr = "";
    if (detailAddress.trim()) {
      addr = `${detailAddress.trim()}, ${selectedDistrict.name}, ${selectedProvince.name}`;
    } else {
      addr = `${selectedDistrict.name}, ${selectedProvince.name}`;
    }
    onChangeText(addr);
    setVisible(false);
  }, [selectedProvince, selectedDistrict, detailAddress, onChangeText]);

  const webTopInset = Platform.OS === "web" ? 20 : 0;

  const renderItem = useCallback(
    ({ item }: { item: ListItem }) => (
      <Pressable
        onPress={() => handleSelect(item)}
        style={({ pressed }) => [
          styles.listItem,
          {
            backgroundColor: pressed ? colors.accentLight : colors.card,
            borderBottomColor: colors.divider,
          },
        ]}
      >
        <Ionicons
          name={
            step === "province"
              ? "location-outline"
              : step === "district"
              ? "business-outline"
              : "home-outline"
          }
          size={18}
          color={colors.accent}
        />
        <Text style={[styles.listItemText, { color: colors.text }]}>{item.name}</Text>
        <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
      </Pressable>
    ),
    [handleSelect, colors, step]
  );

  return (
    <>
      <Pressable
        onPress={openPicker}
        style={[
          styles.trigger,
          {
            backgroundColor: colors.inputBg,
            borderColor: colors.inputBorder,
          },
        ]}
      >
        <Ionicons name="map-outline" size={18} color={colors.accent} />
        <Text
          style={[
            styles.triggerText,
            {
              color: value ? colors.text : colors.textTertiary,
            },
          ]}
          numberOfLines={1}
        >
          {value || placeholder || "Chon dia chi"}
        </Text>
        <Ionicons name="chevron-down" size={16} color={colors.textTertiary} />
      </Pressable>

      <Modal visible={visible} animationType="slide" transparent={false}>
        <View
          style={[
            styles.modalContainer,
            {
              backgroundColor: colors.background,
              paddingTop: (insets.top || webTopInset) + 8,
            },
          ]}
        >
          <View style={[styles.modalHeader, { borderBottomColor: colors.divider }]}>
            <Pressable onPress={handleBack} hitSlop={12} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={24} color={colors.text} />
            </Pressable>
            <Text style={[styles.modalTitle, { color: colors.text }]} numberOfLines={1}>
              {stepTitle}
            </Text>
            <Pressable onPress={() => setVisible(false)} hitSlop={12}>
              <Ionicons name="close" size={24} color={colors.textSecondary} />
            </Pressable>
          </View>

          {step === "province" && (
            <View style={styles.breadcrumb}>
              <View style={[styles.breadcrumbDot, { backgroundColor: colors.accent }]} />
              <Text style={[styles.breadcrumbText, { color: colors.accent }]}>Tinh/TP</Text>
              <Ionicons name="chevron-forward" size={12} color={colors.textTertiary} />
              <View style={[styles.breadcrumbDot, { backgroundColor: colors.textTertiary }]} />
              <Text style={[styles.breadcrumbText, { color: colors.textTertiary }]}>Quan/Huyen</Text>
              <Ionicons name="chevron-forward" size={12} color={colors.textTertiary} />
              <View style={[styles.breadcrumbDot, { backgroundColor: colors.textTertiary }]} />
              <Text style={[styles.breadcrumbText, { color: colors.textTertiary }]}>Phuong/Xa</Text>
            </View>
          )}
          {step === "district" && (
            <View style={styles.breadcrumb}>
              <View style={[styles.breadcrumbDot, { backgroundColor: colors.success }]} />
              <Text style={[styles.breadcrumbText, { color: colors.success }]}>{selectedProvince?.name}</Text>
              <Ionicons name="chevron-forward" size={12} color={colors.textTertiary} />
              <View style={[styles.breadcrumbDot, { backgroundColor: colors.accent }]} />
              <Text style={[styles.breadcrumbText, { color: colors.accent }]}>Quan/Huyen</Text>
              <Ionicons name="chevron-forward" size={12} color={colors.textTertiary} />
              <View style={[styles.breadcrumbDot, { backgroundColor: colors.textTertiary }]} />
              <Text style={[styles.breadcrumbText, { color: colors.textTertiary }]}>Phuong/Xa</Text>
            </View>
          )}
          {step === "ward" && (
            <View style={styles.breadcrumb}>
              <View style={[styles.breadcrumbDot, { backgroundColor: colors.success }]} />
              <Text style={[styles.breadcrumbText, { color: colors.success }]}>{selectedProvince?.name}</Text>
              <Ionicons name="chevron-forward" size={12} color={colors.textTertiary} />
              <View style={[styles.breadcrumbDot, { backgroundColor: colors.success }]} />
              <Text style={[styles.breadcrumbText, { color: colors.success }]}>{selectedDistrict?.name}</Text>
              <Ionicons name="chevron-forward" size={12} color={colors.textTertiary} />
              <View style={[styles.breadcrumbDot, { backgroundColor: colors.accent }]} />
              <Text style={[styles.breadcrumbText, { color: colors.accent }]}>Phuong/Xa</Text>
            </View>
          )}

          <View style={[styles.searchBox, { backgroundColor: colors.card, borderColor: colors.inputBorder }]}>
            <Ionicons name="search" size={18} color={colors.textTertiary} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              value={search}
              onChangeText={setSearch}
              placeholder={`Tim ${step === "province" ? "tinh/thanh pho" : step === "district" ? "quan/huyen" : "phuong/xa"}...`}
              placeholderTextColor={colors.textTertiary}
              autoCorrect={false}
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch("")} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={colors.textTertiary} />
              </Pressable>
            )}
          </View>

          <FlatList
            data={currentList}
            renderItem={renderItem}
            keyExtractor={(item) => item.code}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 20) }}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Ionicons name="search-outline" size={36} color={colors.textTertiary} />
                <Text style={[styles.emptyText, { color: colors.textTertiary }]}>
                  Khong tim thay ket qua
                </Text>
              </View>
            }
          />

          {(step === "district" || step === "ward") && (
            <View
              style={[
                styles.skipFooter,
                {
                  backgroundColor: colors.card,
                  borderTopColor: colors.divider,
                  paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 10),
                },
              ]}
            >
              <TextInput
                style={[
                  styles.detailInput,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                    color: colors.text,
                  },
                ]}
                value={detailAddress}
                onChangeText={setDetailAddress}
                placeholder="Dia chi chi tiet (so nha, duong...)"
                placeholderTextColor={colors.textTertiary}
              />
              <Pressable
                onPress={handleConfirmWithDetail}
                style={[styles.confirmBtn, { backgroundColor: colors.accent }]}
              >
                <Ionicons name="checkmark" size={20} color="#fff" />
                <Text style={styles.confirmText}>Xac nhan</Text>
              </Pressable>
            </View>
          )}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 8,
  },
  triggerText: {
    flex: 1,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  backBtn: {
    width: 32,
  },
  modalTitle: {
    flex: 1,
    fontSize: 17,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
  },
  breadcrumb: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 6,
  },
  breadcrumbDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  breadcrumbText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginVertical: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    padding: 0,
  },
  listItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  listItemText: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 60,
    gap: 12,
  },
  emptyText: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
  skipFooter: {
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 10,
  },
  detailInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  confirmBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 10,
    gap: 6,
  },
  confirmText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
});
