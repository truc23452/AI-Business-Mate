import React, { useState, useCallback } from "react";
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  Pressable,
  Alert,
  Platform,
  useColorScheme,
  Switch,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, Feather } from "@expo/vector-icons";
import { useThemeColors } from "@/constants/colors";
import { useRoute } from "@/lib/route-context";
import { RouteItem } from "@/lib/types";
import RouteItemCard from "@/components/RouteItemCard";
import FilterBar from "@/components/FilterBar";
import SummaryHeader from "@/components/SummaryHeader";
import { router } from "expo-router";

export default function DashboardScreen() {
  const colorScheme = useColorScheme();
  const colors = useThemeColors(colorScheme);
  const insets = useSafeAreaInsets();
  const {
    filteredItems,
    filter,
    setFilter,
    showCompleted,
    setShowCompleted,
    toggleComplete,
    deleteItem,
    totalFee,
    pendingFee,
    collectedFee,
    items,
  } = useRoute();

  const [refreshing, setRefreshing] = useState(false);

  const completedCount = items.filter((i) => i.status === "completed").length;

  const handleDelete = useCallback(
    (id: string) => {
      if (Platform.OS === "web") {
        deleteItem(id);
        return;
      }
      Alert.alert("Xoa muc nay?", "Ban co chac muon xoa?", [
        { text: "Huy", style: "cancel" },
        {
          text: "Xoa",
          style: "destructive",
          onPress: () => deleteItem(id),
        },
      ]);
    },
    [deleteItem]
  );

  const handleEdit = useCallback((item: RouteItem) => {
    router.push({ pathname: "/edit-item", params: { id: item.id } });
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 500);
  }, []);

  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const renderItem = useCallback(
    ({ item }: { item: RouteItem }) => (
      <RouteItemCard
        item={item}
        onToggleComplete={toggleComplete}
        onDelete={handleDelete}
        onEdit={handleEdit}
      />
    ),
    [toggleComplete, handleDelete, handleEdit]
  );

  const ListHeader = useCallback(
    () => (
      <View>
        <SummaryHeader
          totalFee={totalFee}
          pendingFee={pendingFee}
          collectedFee={collectedFee}
          itemCount={items.length}
          completedCount={completedCount}
        />
        <FilterBar filter={filter} onFilterChange={setFilter} />
        <View style={styles.toggleRow}>
          <View style={styles.toggleLeft}>
            <Feather name="eye" size={16} color={colors.textSecondary} />
            <Text style={[styles.toggleLabel, { color: colors.textSecondary }]}>
              Hien da xong
            </Text>
          </View>
          <Switch
            value={showCompleted}
            onValueChange={setShowCompleted}
            trackColor={{ false: colors.inputBorder, true: colors.accent }}
            thumbColor="#fff"
          />
        </View>
      </View>
    ),
    [totalFee, pendingFee, collectedFee, items.length, completedCount, filter, setFilter, showCompleted, setShowCompleted, colors]
  );

  const ListEmpty = useCallback(
    () => (
      <View style={styles.emptyContainer}>
        <Ionicons name="bus-outline" size={56} color={colors.textTertiary} />
        <Text style={[styles.emptyTitle, { color: colors.textSecondary }]}>
          Chua co muc nao
        </Text>
        <Text style={[styles.emptyText, { color: colors.textTertiary }]}>
          Bam nut + de them hang hoa hoac hanh khach
        </Text>
      </View>
    ),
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
        <View style={styles.headerContent}>
          <View>
            <Text style={[styles.headerTitle, { color: colors.text }]}>Bus Mate</Text>
            <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
              {new Date().toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "long" })}
            </Text>
          </View>
          <Pressable
            onPress={() => router.push("/report")}
            style={({ pressed }) => [
              styles.reportBtn,
              { backgroundColor: colors.accentLight, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Ionicons name="bar-chart-outline" size={20} color={colors.accent} />
          </Pressable>
          <Pressable
            onPress={() => router.push("/saved-locations")}
            style={({ pressed }) => [
              styles.reportBtn,
              { backgroundColor: colors.inputBg, opacity: pressed ? 0.7 : 1, marginLeft: 8 },
            ]}
          >
            <Ionicons name="location-outline" size={20} color={colors.textSecondary} />
          </Pressable>
        </View>
      </View>

      <FlatList
        data={filteredItems}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={ListEmpty}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: Platform.OS === "web" ? 34 + 84 : 100 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />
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
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
  reportBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  listContent: {
    paddingTop: 14,
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  toggleLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  toggleLabel: {
    fontSize: 14,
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
