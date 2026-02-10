import React from "react";
import {
  StyleSheet,
  View,
  Text,
  Pressable,
  Linking,
  Platform,
  useColorScheme,
} from "react-native";
import { Ionicons, MaterialCommunityIcons, Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn, FadeOut, Layout } from "react-native-reanimated";
import { useThemeColors } from "@/constants/colors";
import { RouteItem } from "@/lib/types";

interface Props {
  item: RouteItem;
  onToggleComplete: (id: string) => void;
  onDelete: (id: string) => void;
  onEdit: (item: RouteItem) => void;
}

function formatCurrency(amount: number): string {
  if (amount >= 1000000) {
    return (amount / 1000000).toFixed(1).replace(/\.0$/, "") + "tr";
  }
  if (amount >= 1000) {
    return (amount / 1000).toFixed(0) + "k";
  }
  return amount.toLocaleString("vi-VN") + "d";
}

export default function RouteItemCard({ item, onToggleComplete, onDelete, onEdit }: Props) {
  const colorScheme = useColorScheme();
  const colors = useThemeColors(colorScheme);
  const isCompleted = item.status === "completed";
  const isCargo = item.type === "cargo";

  const handleCallReceiver = () => {
    if (item.phone) {
      Linking.openURL(`tel:${item.phone}`);
    }
  };

  const handleCallSender = () => {
    if (item.phoneSender) {
      Linking.openURL(`tel:${item.phoneSender}`);
    }
  };

  const handleToggle = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    onToggleComplete(item.id);
  };

  const typeColor = isCargo ? colors.cargo : colors.passenger;
  const typeBgColor = isCargo ? colors.cargoLight : colors.passengerLight;

  return (
    <Animated.View
      entering={FadeIn.duration(300)}
      exiting={FadeOut.duration(200)}
      layout={Layout.springify()}
    >
      <Pressable
        onPress={() => onEdit(item)}
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: colors.card,
            borderColor: isCompleted ? colors.success : colors.cardBorder,
            borderLeftColor: typeColor,
            opacity: isCompleted ? 0.7 : pressed ? 0.95 : 1,
            transform: [{ scale: pressed ? 0.98 : 1 }],
          },
        ]}
      >
        <View style={styles.cardHeader}>
          <View style={styles.headerLeft}>
            <View style={[styles.typeBadge, { backgroundColor: typeBgColor }]}>
              <MaterialCommunityIcons
                name={isCargo ? "package-variant" : "seat-passenger"}
                size={14}
                color={typeColor}
              />
              <Text style={[styles.typeText, { color: typeColor }]}>
                {isCargo ? "Hang" : "Khach"}
              </Text>
            </View>
            <Text
              style={[
                styles.name,
                { color: colors.text },
                isCompleted && styles.nameCompleted,
              ]}
              numberOfLines={1}
            >
              {item.name}
            </Text>
          </View>

          <Pressable
            onPress={handleToggle}
            hitSlop={12}
            style={({ pressed }) => [
              styles.checkBtn,
              {
                backgroundColor: isCompleted ? colors.success : "transparent",
                borderColor: isCompleted ? colors.success : colors.inputBorder,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            {isCompleted && (
              <Ionicons name="checkmark" size={18} color="#fff" />
            )}
          </Pressable>
        </View>

        <View style={styles.cardBody}>
          {item.recipientOrSeat ? (
            <View style={styles.infoRow}>
              <Feather name={isCargo ? "user" : "hash"} size={14} color={colors.textSecondary} />
              <Text style={[styles.infoText, { color: colors.textSecondary }]} numberOfLines={1}>
                {isCargo ? item.recipientOrSeat : `Ghe ${item.recipientOrSeat}`}
              </Text>
            </View>
          ) : null}

          {item.pickupAddress ? (
            <View style={styles.infoRow}>
              <Ionicons name="arrow-up-circle-outline" size={14} color={colors.cargo} />
              <Text style={[styles.infoText, { color: colors.textSecondary }]} numberOfLines={1}>
                {item.pickupAddress}
              </Text>
            </View>
          ) : null}

          {item.deliveryAddress ? (
            <View style={styles.infoRow}>
              <Ionicons name="arrow-down-circle-outline" size={14} color={colors.accent} />
              <Text style={[styles.infoText, { color: colors.textSecondary }]} numberOfLines={1}>
                {item.deliveryAddress}
              </Text>
            </View>
          ) : null}

          {item.notes ? (
            <View style={styles.infoRow}>
              <Feather name="file-text" size={14} color={colors.textSecondary} />
              <Text style={[styles.infoText, { color: colors.textTertiary }]} numberOfLines={1}>
                {item.notes}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={[styles.cardFooter, { borderTopColor: colors.divider }]}>
          <View style={styles.feeContainer}>
            <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>Thu</Text>
            <Text style={[styles.feeAmount, { color: colors.accent }]}>
              {formatCurrency(item.fee)}
            </Text>
          </View>

          <View style={styles.actions}>
            {isCargo && item.phoneSender ? (
              <Pressable onPress={handleCallSender} hitSlop={8} style={styles.actionBtn}>
                <Ionicons name="call-outline" size={20} color={colors.cargo} />
              </Pressable>
            ) : null}

            {item.phone ? (
              <Pressable onPress={handleCallReceiver} hitSlop={8} style={styles.actionBtn}>
                <Ionicons name="call" size={20} color={colors.success} />
              </Pressable>
            ) : null}

            <Pressable
              onPress={() => {
                if (Platform.OS !== "web") {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }
                onDelete(item.id);
              }}
              hitSlop={8}
              style={styles.actionBtn}
            >
              <Feather name="trash-2" size={18} color={colors.danger} />
            </Pressable>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    borderLeftWidth: 4,
    marginHorizontal: 16,
    marginBottom: 10,
    overflow: "hidden",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 6,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 10,
  },
  typeBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  typeText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
  },
  name: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    flex: 1,
  },
  nameCompleted: {
    textDecorationLine: "line-through",
    opacity: 0.6,
  },
  checkBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  cardBody: {
    paddingHorizontal: 14,
    paddingBottom: 10,
    gap: 5,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  infoText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    flex: 1,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  feeContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  feeLabel: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  feeAmount: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  actionBtn: {
    padding: 4,
  },
});
