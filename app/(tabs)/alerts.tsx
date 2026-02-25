import React, { useState, useEffect, useCallback } from "react";
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  Pressable,
  Switch,
  Platform,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Location from "expo-location";
import Constants from "expo-constants";
import { useThemeColors } from "@/constants/colors";
import { useRoute } from "@/lib/route-context";
import { AlertHistoryEntry, RouteItem } from "@/lib/types";
import { loadAlertHistory } from "@/lib/storage";

interface AlertItemProps {
  item: RouteItem;
  onToggleAlert: (id: string) => void;
  onChangeRadius: (id: string, radius: number) => void;
  colors: ReturnType<typeof useThemeColors>;
}

function AlertItem({ item, onToggleAlert, onChangeRadius, colors }: AlertItemProps) {
  const isCargo = item.type === "cargo";
  const typeColor = isCargo ? colors.cargo : colors.passenger;
  const radiusOptions = [1, 2, 5, 10];

  return (
    <View style={[styles.alertCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
      <View style={styles.alertCardHeader}>
        <View style={styles.alertCardLeft}>
          <MaterialCommunityIcons
            name={isCargo ? "package-variant" : "seat-passenger"}
            size={20}
            color={typeColor}
          />
          <View style={{ flex: 1 }}>
            <Text style={[styles.alertName, { color: colors.text }]} numberOfLines={1}>
              {item.name}
            </Text>
            {item.deliveryAddress ? (
              <Text style={[styles.alertAddress, { color: colors.textSecondary }]} numberOfLines={1}>
                {item.deliveryAddress}
              </Text>
            ) : null}
          </View>
        </View>
        <Switch
          value={item.alertEnabled}
          onValueChange={() => onToggleAlert(item.id)}
          trackColor={{ false: colors.inputBorder, true: colors.accent }}
          thumbColor="#fff"
        />
      </View>

      {item.alertEnabled && (
        <View style={styles.radiusSection}>
          <Text style={[styles.radiusLabel, { color: colors.textSecondary }]}>Ban kinh canh bao:</Text>
          <View style={styles.radiusOptions}>
            {radiusOptions.map((r) => (
              <Pressable
                key={r}
                onPress={() => onChangeRadius(item.id, r)}
                style={[
                  styles.radiusBtnSmall,
                  {
                    backgroundColor: item.alertRadius === r ? colors.accent : colors.inputBg,
                    borderColor: item.alertRadius === r ? colors.accent : colors.inputBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.radiusTextSmall,
                    { color: item.alertRadius === r ? "#fff" : colors.textSecondary },
                  ]}
                >
                  {r}km
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

export default function AlertsScreen() {
  const colorScheme = useColorScheme();
  const colors = useThemeColors(colorScheme);
  const insets = useSafeAreaInsets();
  const { items, toggleAlert, updateItem } = useRoute();
  const [locationStatus, setLocationStatus] = useState<string>("checking");
  const [history, setHistory] = useState<AlertHistoryEntry[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showDebug, setShowDebug] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const pendingItems = items.filter((i) => i.status === "pending");
  const enabledAlerts = pendingItems.filter((i) => i.alertEnabled);

  useEffect(() => {
    checkLocationPermission();
  }, []);

  // refresh history effect is placed after its declaration to satisfy TS

  const checkLocationPermission = async () => {
    if (Platform.OS === "web") {
      setLocationStatus("web");
      return;
    }
    if (Constants.appOwnership === "expo") {
      setLocationStatus("expo");
      return;
    }
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      setLocationStatus(status);
    } catch {
      setLocationStatus("error");
    }
  };

  const refreshHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const entries = await loadAlertHistory();
      const sorted = [...entries].sort((a, b) => b.createdAt - a.createdAt);
      setHistory(sorted);
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    refreshHistory();
  }, [refreshHistory]);

  const requestPermission = async () => {
    if (Platform.OS === "web") return;
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setLocationStatus(status);
    } catch {
      setLocationStatus("error");
    }
  };

  const handleChangeRadius = useCallback(
    (id: string, radius: number) => {
      updateItem(id, { alertRadius: radius });
    },
    [updateItem]
  );

  const renderItem = useCallback(
    ({ item }: { item: RouteItem }) => (
      <AlertItem
        item={item}
        onToggleAlert={toggleAlert}
        onChangeRadius={handleChangeRadius}
        colors={colors}
      />
    ),
    [toggleAlert, handleChangeRadius, colors]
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
        <Text style={[styles.headerTitle, { color: colors.text }]}>Canh bao</Text>
        <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
          {enabledAlerts.length} diem dang bat
        </Text>
      </View>

      {locationStatus !== "granted" && locationStatus !== "web" && (
        <View style={[styles.permissionBanner, { backgroundColor: colors.warningLight }]}>
          <Ionicons name="warning-outline" size={20} color={colors.warning} />
          <Text style={[styles.permissionText, { color: colors.text }]}>
            Can quyen vi tri de canh bao chinh xac
          </Text>
          <Pressable
            onPress={requestPermission}
            style={[styles.permissionBtn, { backgroundColor: colors.warning }]}
          >
            <Text style={styles.permissionBtnText}>Bat</Text>
          </Pressable>
        </View>
      )}

      <View style={[styles.statusBar, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <View style={styles.statusItem}>
          <View style={[styles.statusDot, { backgroundColor: colors.success }]} />
          <Text style={[styles.statusText, { color: colors.textSecondary }]}>
            {enabledAlerts.length} canh bao dang hoat dong
          </Text>
        </View>
        <View style={styles.statusItem}>
          <Ionicons name="location" size={16} color={colors.accent} />
          <Text style={[styles.statusText, { color: colors.textSecondary }]}>
            {locationStatus === "granted" || locationStatus === "web" ? "GPS bat" : "GPS tat"}
          </Text>
        </View>
        <Pressable
          onPress={() => setShowDebug((v) => !v)}
          style={styles.debugToggle}
        >
          <Ionicons name="bug-outline" size={16} color={colors.textSecondary} />
          <Text style={[styles.statusText, { color: colors.textSecondary }]}>
            Debug
          </Text>
        </Pressable>
      </View>

      {showDebug && (
        <View style={[styles.debugPanel, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <Text style={[styles.debugText, { color: colors.textSecondary }]}>
            GPS: {locationStatus}
          </Text>
          <Text style={[styles.debugText, { color: colors.textSecondary }]}>
            Diem dang bat: {enabledAlerts.length}
          </Text>
          <Text style={[styles.debugText, { color: colors.textSecondary }]}>
            So lan canh bao: {history.length}
          </Text>
          <Text style={[styles.debugText, { color: colors.textSecondary }]}>
            Lan gan nhat:{" "}
            {history[0]
              ? new Date(history[0].createdAt).toLocaleTimeString("vi-VN", {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "Chua co"}
          </Text>
        </View>
      )}

      <View style={[styles.historyHeader, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <Pressable
          style={styles.historyTitleRow}
          onPress={() => setShowHistory((v) => !v)}
        >
          <Ionicons name="time-outline" size={18} color={colors.accent} />
          <Text style={[styles.historyTitle, { color: colors.text }]}>
            Lich su canh bao
          </Text>
          <Text style={[styles.historyCount, { color: colors.textSecondary }]}>
            {history.length}
          </Text>
        </Pressable>
        <Pressable
          onPress={refreshHistory}
          disabled={loadingHistory}
          style={styles.historyRefreshBtn}
        >
          <Ionicons
            name="refresh"
            size={16}
            color={loadingHistory ? colors.textTertiary : colors.textSecondary}
          />
        </Pressable>
      </View>

      {showHistory && (
        <View style={[styles.historyList, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          {history.length === 0 ? (
            <Text style={[styles.historyEmptyText, { color: colors.textSecondary }]}>
              Chua co canh bao nao
            </Text>
          ) : (
            history.slice(0, 20).map((entry) => {
              const time = new Date(entry.createdAt).toLocaleTimeString("vi-VN", {
                hour: "2-digit",
                minute: "2-digit",
              });
              const isCargo = entry.itemType === "cargo";
              const iconName = isCargo ? "cube-outline" : "person-outline";
              const distanceKm = entry.distanceKm;
              const distanceText =
                distanceKm < 1
                  ? Math.round(distanceKm * 1000) + "m"
                  : distanceKm.toFixed(1).replace(/\.0$/, "") + "km";
              return (
                <View key={entry.id} style={styles.historyItem}>
                  <View style={styles.historyItemLeft}>
                    <Ionicons
                      name={iconName}
                      size={18}
                      color={isCargo ? colors.cargo : colors.passenger}
                    />
                    <View style={styles.historyItemText}>
                      <Text
                        style={[styles.historyItemTitle, { color: colors.text }]}
                        numberOfLines={1}
                      >
                        {entry.itemName}
                      </Text>
                      <Text
                        style={[styles.historyItemSubtitle, { color: colors.textSecondary }]}
                        numberOfLines={1}
                      >
                        Cach {distanceText} • {time}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })
          )}
        </View>
      )}

      <FlatList
        data={pendingItems}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: Platform.OS === "web" ? 34 + 84 : 100 },
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="notifications-off-outline" size={56} color={colors.textTertiary} />
            <Text style={[styles.emptyTitle, { color: colors.textSecondary }]}>
              Khong co canh bao
            </Text>
            <Text style={[styles.emptyText, { color: colors.textTertiary }]}>
              Them hang/khach de cai dat canh bao vi tri
            </Text>
          </View>
        }
      />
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
  headerSubtitle: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  permissionBanner: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginTop: 12,
    padding: 14,
    borderRadius: 12,
    gap: 10,
  },
  permissionText: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  permissionBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  permissionBtnText: {
    color: "#fff",
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  statusBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: 16,
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  debugToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  debugPanel: {
    marginHorizontal: 16,
    marginTop: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  debugText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  listContent: {
    paddingTop: 12,
    paddingHorizontal: 16,
    gap: 10,
  },
  alertCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  alertCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  alertCardLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
    marginRight: 12,
  },
  alertName: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  alertAddress: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  radiusSection: {
    gap: 8,
  },
  radiusLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  radiusOptions: {
    flexDirection: "row",
    gap: 8,
  },
  radiusBtnSmall: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
  },
  radiusTextSmall: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  historyHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: 16,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  historyTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  historyTitle: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  historyCount: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  historyRefreshBtn: {
    padding: 4,
  },
  historyList: {
    marginHorizontal: 16,
    marginTop: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    gap: 6,
  },
  historyEmptyText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  historyItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
  },
  historyItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  historyItemText: {
    flex: 1,
  },
  historyItemTitle: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  historyItemSubtitle: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  emptyContainer: {
    alignItems: "center",
    paddingTop: 60,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    paddingHorizontal: 40,
  },
});
