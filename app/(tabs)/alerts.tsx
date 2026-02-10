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
import { useThemeColors } from "@/constants/colors";
import { useRoute } from "@/lib/route-context";
import { RouteItem } from "@/lib/types";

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
            {item.address ? (
              <Text style={[styles.alertAddress, { color: colors.textSecondary }]} numberOfLines={1}>
                {item.address}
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

  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const pendingItems = items.filter((i) => i.status === "pending");
  const enabledAlerts = pendingItems.filter((i) => i.alertEnabled);

  useEffect(() => {
    checkLocationPermission();
  }, []);

  const checkLocationPermission = async () => {
    if (Platform.OS === "web") {
      setLocationStatus("web");
      return;
    }
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      setLocationStatus(status);
    } catch {
      setLocationStatus("error");
    }
  };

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
      </View>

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
