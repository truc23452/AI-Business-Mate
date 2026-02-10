import React from "react";
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Pressable,
  Platform,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons, Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useThemeColors } from "@/constants/colors";
import { useRoute } from "@/lib/route-context";

function formatVND(amount: number): string {
  return amount.toLocaleString("vi-VN") + "d";
}

export default function ReportScreen() {
  const colorScheme = useColorScheme();
  const colors = useThemeColors(colorScheme);
  const insets = useSafeAreaInsets();
  const { getDaySummary, clearCompleted, items } = useRoute();

  const summary = getDaySummary();
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const completionRate =
    summary.totalItems > 0
      ? Math.round((summary.completedItems / summary.totalItems) * 100)
      : 0;

  const collectionRate =
    summary.totalFeeExpected > 0
      ? Math.round((summary.totalFeeCollected / summary.totalFeeExpected) * 100)
      : 0;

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
        <Text style={[styles.headerTitle, { color: colors.text }]}>Bao cao</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.dateCard, { backgroundColor: colors.primary }]}>
          <Ionicons name="calendar" size={20} color="rgba(255,255,255,0.7)" />
          <Text style={styles.dateText}>{summary.date}</Text>
        </View>

        <View style={[styles.mainStats, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={styles.mainStatRow}>
            <View style={styles.mainStatItem}>
              <Text style={[styles.mainStatValue, { color: colors.accent }]}>
                {formatVND(summary.totalFeeCollected)}
              </Text>
              <Text style={[styles.mainStatLabel, { color: colors.textSecondary }]}>Da thu</Text>
            </View>
            <View style={[styles.mainStatDivider, { backgroundColor: colors.divider }]} />
            <View style={styles.mainStatItem}>
              <Text style={[styles.mainStatValue, { color: colors.text }]}>
                {formatVND(summary.totalFeeExpected)}
              </Text>
              <Text style={[styles.mainStatLabel, { color: colors.textSecondary }]}>Tong cuoc</Text>
            </View>
          </View>

          <View style={[styles.progressBar, { backgroundColor: colors.inputBg }]}>
            <View
              style={[
                styles.progressFill,
                { width: `${collectionRate}%`, backgroundColor: colors.accent },
              ]}
            />
          </View>
          <Text style={[styles.progressText, { color: colors.textSecondary }]}>
            {collectionRate}% cuoc phi da thu
          </Text>
        </View>

        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <View style={[styles.statIconWrap, { backgroundColor: colors.successLight }]}>
              <Ionicons name="checkmark-done" size={22} color={colors.success} />
            </View>
            <Text style={[styles.statCardValue, { color: colors.text }]}>
              {summary.completedItems}/{summary.totalItems}
            </Text>
            <Text style={[styles.statCardLabel, { color: colors.textSecondary }]}>Hoan thanh</Text>
            <View style={[styles.miniProgress, { backgroundColor: colors.inputBg }]}>
              <View
                style={[
                  styles.miniProgressFill,
                  { width: `${completionRate}%`, backgroundColor: colors.success },
                ]}
              />
            </View>
          </View>

          <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <View style={[styles.statIconWrap, { backgroundColor: colors.cargoLight }]}>
              <MaterialCommunityIcons name="package-variant" size={22} color={colors.cargo} />
            </View>
            <Text style={[styles.statCardValue, { color: colors.text }]}>
              {summary.completedCargo}/{summary.totalCargo}
            </Text>
            <Text style={[styles.statCardLabel, { color: colors.textSecondary }]}>Hang hoa</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <View style={[styles.statIconWrap, { backgroundColor: colors.passengerLight }]}>
              <MaterialCommunityIcons name="seat-passenger" size={22} color={colors.passenger} />
            </View>
            <Text style={[styles.statCardValue, { color: colors.text }]}>
              {summary.completedPassengers}/{summary.totalPassengers}
            </Text>
            <Text style={[styles.statCardLabel, { color: colors.textSecondary }]}>Hanh khach</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <View style={[styles.statIconWrap, { backgroundColor: colors.warningLight }]}>
              <Ionicons name="time-outline" size={22} color={colors.warning} />
            </View>
            <Text style={[styles.statCardValue, { color: colors.text }]}>
              {summary.totalItems - summary.completedItems}
            </Text>
            <Text style={[styles.statCardLabel, { color: colors.textSecondary }]}>Con lai</Text>
          </View>
        </View>

        {summary.completedItems > 0 && (
          <Pressable
            onPress={clearCompleted}
            style={({ pressed }) => [
              styles.clearBtn,
              {
                backgroundColor: colors.dangerLight,
                borderColor: colors.danger,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Feather name="trash-2" size={18} color={colors.danger} />
            <Text style={[styles.clearBtnText, { color: colors.danger }]}>
              Xoa {summary.completedItems} muc da hoan thanh
            </Text>
          </Pressable>
        )}
      </ScrollView>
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
  content: {
    padding: 16,
    gap: 14,
  },
  dateCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
  },
  dateText: {
    color: "#fff",
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  mainStats: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  mainStatRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  mainStatItem: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  mainStatValue: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
  },
  mainStatLabel: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  mainStatDivider: {
    width: 1,
    height: 40,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
  },
  progressText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  statCard: {
    width: "48%",
    flexGrow: 1,
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 8,
    alignItems: "center",
  },
  statIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  statCardValue: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
  },
  statCardLabel: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  miniProgress: {
    width: "100%",
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
  },
  miniProgressFill: {
    height: "100%",
    borderRadius: 2,
  },
  clearBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
    marginTop: 8,
  },
  clearBtnText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
});
