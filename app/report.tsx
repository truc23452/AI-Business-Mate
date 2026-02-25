import React, { useEffect, useMemo, useState, useCallback } from "react";
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Pressable,
  Platform,
  Alert,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons, Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useThemeColors } from "@/constants/colors";
import { useRoute } from "@/lib/route-context";
import { AlertHistoryEntry, DailyReport } from "@/lib/types";
import { loadAlertHistory, loadDailyReports, upsertDailyReport } from "@/lib/storage";
import { fetch } from "expo/fetch";
import { getApiUrl } from "@/lib/query-client";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import DatePickerModal from "@/components/DatePickerModal";

function formatVND(amount: number): string {
  return amount.toLocaleString("vi-VN") + "d";
}

export default function ReportScreen() {
  const colorScheme = useColorScheme();
  const colors = useThemeColors(colorScheme);
  const insets = useSafeAreaInsets();
  const { getDaySummary, clearCompleted, undoClearCompleted, canUndoClear } = useRoute();
  const [todayAlertHistory, setTodayAlertHistory] = useState<AlertHistoryEntry[]>([]);
  const [selectedDateISO, setSelectedDateISO] = useState<string>(new Date().toISOString().slice(0, 10));
  const [dailyReport, setDailyReport] = useState<DailyReport | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [errorReport, setErrorReport] = useState<string | null>(null);
  const [datePickerVisible, setDatePickerVisible] = useState(false);

  const summary = useMemo(() => getDaySummary(), [getDaySummary]);
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  useEffect(() => {
    const loadHistory = async () => {
      const all = await loadAlertHistory();
      const now = new Date();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const endOfDay = startOfDay + 24 * 60 * 60 * 1000;
      const filtered = all.filter(
        (entry) => entry.createdAt >= startOfDay && entry.createdAt < endOfDay
      );
      const sorted = [...filtered].sort((a, b) => b.createdAt - a.createdAt);
      setTodayAlertHistory(sorted);
    };
    loadHistory();
  }, []);

  const loadDailyReportSelected = useCallback(async () => {
    setLoadingReport(true);
    setErrorReport(null);
    try {
      const localReports = await loadDailyReports();
      const found = localReports.find((r) => r.dateISO === selectedDateISO);
      if (found) {
        setDailyReport(found);
        return;
      }
      const api = getApiUrl();
      if (api) {
        try {
          const res = await fetch(`${api}api/reports/${selectedDateISO}`);
          if (res.ok) {
            const data = (await res.json()) as DailyReport;
            setDailyReport(data);
            return;
          }
        } catch {}
      }
      const isToday = selectedDateISO === new Date().toISOString().slice(0, 10);
      if (isToday) {
        const computed: DailyReport = {
          dateISO: selectedDateISO,
          summary,
          alertCount: todayAlertHistory.length,
          cargoItems: summary.totalCargo,
          passengerItems: summary.totalPassengers,
          meta: { generatedAt: Date.now() },
        };
        setDailyReport(computed);
        await upsertDailyReport(computed);
        if (api) {
          try {
            const res = await fetch(`${api}api/reports`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(computed),
            });
            res.ok;
          } catch {}
        }
      } else {
        setDailyReport(null);
        setErrorReport("Khong co du lieu bao cao cho ngay nay");
      }
    } finally {
      setLoadingReport(false);
    }
  }, [selectedDateISO, summary, todayAlertHistory]);

  useEffect(() => {
    loadDailyReportSelected();
  }, [loadDailyReportSelected]);

  const goPrevDay = useCallback(() => {
    const d = new Date(selectedDateISO);
    d.setDate(d.getDate() - 1);
    setSelectedDateISO(d.toISOString().slice(0, 10));
  }, [selectedDateISO]);

  const goNextDay = useCallback(() => {
    const d = new Date(selectedDateISO);
    d.setDate(d.getDate() + 1);
    setSelectedDateISO(d.toISOString().slice(0, 10));
  }, [selectedDateISO]);

  const openDatePicker = useCallback(() => {
    setDatePickerVisible(true);
  }, []);
  const closeDatePicker = useCallback(() => {
    setDatePickerVisible(false);
  }, []);
  const selectDateFromPicker = useCallback(
    (dateISO: string) => {
      setSelectedDateISO(dateISO);
      setDatePickerVisible(false);
    },
    []
  );

  const exportCSV = useCallback(async () => {
    try {
      const filename = `report-${selectedDateISO}.csv`;
      const api = getApiUrl();
      if (Platform.OS === "web") {
        let text = "";
        if (api) {
          try {
            const res = await fetch(`${api}api/reports/${selectedDateISO}/export?format=csv`);
            if (res.ok) {
              text = await res.text();
            }
          } catch {}
        }
        if (!text) {
          const lines = [
            ["Date", selectedDateISO],
            ["TotalItems", String(summary.totalItems)],
            ["CompletedItems", String(summary.completedItems)],
            ["Cargo", String(summary.totalCargo)],
            ["Passengers", String(summary.totalPassengers)],
            ["TotalFeeCollected", String(summary.totalFeeCollected)],
            ["TotalFeeExpected", String(summary.totalFeeExpected)],
            ["Alerts", String(todayAlertHistory.length)],
          ];
          text = lines.map((r) => r.join(",")).join("\n");
        }
        const blob = new Blob([text], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        return;
      } else {
        let csvText = "";
        if (api) {
          try {
            const res = await fetch(`${api}api/reports/${selectedDateISO}/export?format=csv`);
            if (res.ok) {
              csvText = await res.text();
            }
          } catch {}
        }
        if (!csvText) {
          const lines = [
            ["Date", selectedDateISO],
            ["TotalItems", String(summary.totalItems)],
            ["CompletedItems", String(summary.completedItems)],
            ["Cargo", String(summary.totalCargo)],
            ["Passengers", String(summary.totalPassengers)],
            ["TotalFeeCollected", String(summary.totalFeeCollected)],
            ["TotalFeeExpected", String(summary.totalFeeExpected)],
            ["Alerts", String(todayAlertHistory.length)],
          ];
          csvText = lines.map((r) => r.join(",")).join("\n");
        }
        const baseDir =
          (((FileSystem as any).cacheDirectory as string | null) ||
            ((FileSystem as any).documentDirectory as string | null) ||
            "") as string;
        const uri = `${baseDir}${filename}`;
        await FileSystem.writeAsStringAsync(uri, csvText);
        const canShare = await Sharing.isAvailableAsync();
        if (canShare) {
          await Sharing.shareAsync(uri, {
            mimeType: "text/csv",
            dialogTitle: `Chia sẻ ${filename}`,
          });
        } else {
          Alert.alert("Da luu file", `Duong dan: ${uri}`);
        }
        return;
      }
    } catch {
      Alert.alert("Loi", "Khong the tai file bao cao");
    }
  }, [selectedDateISO]);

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
        <View style={{ flex: 1, alignItems: "center" }}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Bao cao</Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>{selectedDateISO}</Text>
        </View>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Pressable onPress={goPrevDay} hitSlop={12}>
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </Pressable>
          <Pressable onPress={goNextDay} hitSlop={12}>
            <Ionicons name="chevron-forward" size={22} color={colors.text} />
          </Pressable>
          <Pressable onPress={openDatePicker} hitSlop={12}>
            <Ionicons name="calendar" size={20} color={colors.text} />
          </Pressable>
          <Pressable onPress={exportCSV} hitSlop={12}>
            <Feather name="download" size={20} color={colors.text} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        {loadingReport ? (
          <View style={[styles.dateCard, { backgroundColor: colors.primary }]}>
            <Ionicons name="calendar" size={20} color="rgba(255,255,255,0.7)" />
            <Text style={styles.dateText}>Dang tai...</Text>
          </View>
        ) : errorReport ? (
          <View style={[styles.dateCard, { backgroundColor: colors.warning }]}>
            <Ionicons name="alert-circle" size={20} color="#fff" />
            <Text style={styles.dateText}>{errorReport}</Text>
          </View>
        ) : (
          <View style={[styles.dateCard, { backgroundColor: colors.primary }]}>
            <Ionicons name="calendar" size={20} color="rgba(255,255,255,0.7)" />
            <Pressable onPress={openDatePicker} hitSlop={8}>
              <Text style={styles.dateText}>{selectedDateISO}</Text>
            </Pressable>
          </View>
        )}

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

        {todayAlertHistory.length > 0 && (
          <View
            style={[
              styles.alertHistoryCard,
              { backgroundColor: colors.card, borderColor: colors.cardBorder },
            ]}
          >
            <View style={styles.alertHistoryHeader}>
              <View style={styles.alertHistoryHeaderLeft}>
                <Ionicons name="notifications-outline" size={20} color={colors.accent} />
                <Text style={[styles.alertHistoryTitle, { color: colors.text }]}>
                  Lich su canh bao hom nay
                </Text>
              </View>
              <Text style={[styles.alertHistoryCount, { color: colors.textSecondary }]}>
                {todayAlertHistory.length}
              </Text>
            </View>
            {todayAlertHistory.slice(0, 10).map((entry) => {
              const time = new Date(entry.createdAt).toLocaleTimeString("vi-VN", {
                hour: "2-digit",
                minute: "2-digit",
              });
              const distanceKm = entry.distanceKm;
              const distanceText =
                distanceKm < 1
                  ? Math.round(distanceKm * 1000) + "m"
                  : distanceKm.toFixed(1).replace(/\.0$/, "") + "km";
              const iconName =
                entry.itemType === "cargo" ? "cube-outline" : "person-outline";
              const iconColor =
                entry.itemType === "cargo" ? colors.cargo : colors.passenger;
              return (
                <View key={entry.id} style={styles.alertHistoryItem}>
                  <Ionicons name={iconName} size={18} color={iconColor} />
                  <View style={styles.alertHistoryItemText}>
                    <Text
                      style={[styles.alertHistoryItemTitle, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {entry.itemName}
                    </Text>
                    <Text
                      style={[
                        styles.alertHistoryItemSubtitle,
                        { color: colors.textSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      Cach {distanceText} • {time}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}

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
        {canUndoClear && (
          <Pressable
            onPress={undoClearCompleted}
            style={({ pressed }) => [
              styles.clearBtn,
              {
                backgroundColor: colors.inputBg,
                borderColor: colors.inputBorder,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Ionicons name="arrow-undo-outline" size={18} color={colors.textSecondary} />
            <Text style={[styles.clearBtnText, { color: colors.textSecondary }]}>
              Hoan tac xoa muc da hoan thanh
            </Text>
          </Pressable>
        )}
      </ScrollView>
      <DatePickerModal
        visible={datePickerVisible}
        initialDateISO={selectedDateISO}
        onClose={closeDatePicker}
        onSelect={selectDateFromPicker}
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
  headerSubtitle: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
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
  alertHistoryCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  alertHistoryHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  alertHistoryHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  alertHistoryTitle: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  alertHistoryCount: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  alertHistoryItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  alertHistoryItemText: {
    flex: 1,
  },
  alertHistoryItemTitle: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  alertHistoryItemSubtitle: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
});
