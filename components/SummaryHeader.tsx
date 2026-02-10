import React from "react";
import { StyleSheet, View, Text, useColorScheme } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useThemeColors } from "@/constants/colors";

interface Props {
  totalFee: number;
  pendingFee: number;
  collectedFee: number;
  itemCount: number;
  completedCount: number;
}

function formatVND(amount: number): string {
  if (amount >= 1000000) {
    return (amount / 1000000).toFixed(1).replace(/\.0$/, "") + " tr";
  }
  if (amount >= 1000) {
    return (amount / 1000).toFixed(0) + "k";
  }
  return amount.toLocaleString("vi-VN") + "d";
}

export default function SummaryHeader({ totalFee, pendingFee, collectedFee, itemCount, completedCount }: Props) {
  const colorScheme = useColorScheme();
  const colors = useThemeColors(colorScheme);

  return (
    <View style={[styles.container, { backgroundColor: colors.primary }]}>
      <View style={styles.mainAmount}>
        <Text style={styles.totalLabel}>Can thu</Text>
        <Text style={styles.totalAmount}>{formatVND(pendingFee)}</Text>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <View style={[styles.statIcon, { backgroundColor: "rgba(255,255,255,0.15)" }]}>
            <Ionicons name="checkmark-circle" size={16} color="#27AE60" />
          </View>
          <View>
            <Text style={styles.statValue}>{formatVND(collectedFee)}</Text>
            <Text style={styles.statLabel}>Da thu</Text>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: "rgba(255,255,255,0.2)" }]} />

        <View style={styles.statItem}>
          <View style={[styles.statIcon, { backgroundColor: "rgba(255,255,255,0.15)" }]}>
            <Ionicons name="document-text" size={16} color="#F39C12" />
          </View>
          <View>
            <Text style={styles.statValue}>{completedCount}/{itemCount}</Text>
            <Text style={styles.statLabel}>Hoan thanh</Text>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: "rgba(255,255,255,0.2)" }]} />

        <View style={styles.statItem}>
          <View style={[styles.statIcon, { backgroundColor: "rgba(255,255,255,0.15)" }]}>
            <Ionicons name="wallet" size={16} color="#FF6B35" />
          </View>
          <View>
            <Text style={styles.statValue}>{formatVND(totalFee)}</Text>
            <Text style={styles.statLabel}>Tong cuoc</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginBottom: 14,
    borderRadius: 16,
    padding: 18,
    gap: 16,
  },
  mainAmount: {
    alignItems: "center",
    gap: 4,
  },
  totalLabel: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  totalAmount: {
    color: "#FF6B35",
    fontSize: 36,
    fontFamily: "Inter_700Bold",
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  statIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  statValue: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Inter_700Bold",
  },
  statLabel: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  divider: {
    width: 1,
    height: 30,
  },
});
