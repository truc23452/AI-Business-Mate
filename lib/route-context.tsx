import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode, useCallback, useRef } from "react";
import { AppState, Platform, Vibration } from "react-native";
import Constants from "expo-constants";
import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import * as Notifications from "expo-notifications";
import * as Haptics from "expo-haptics";
import { AlertHistoryEntry, RouteItem, ItemType, FilterType, DaySummary } from "./types";
import { appendAlertHistoryEntry, loadItems, saveItems, generateId } from "./storage";
import { findTriggeredAlerts, formatAlertBody, formatAlertTitle, logAlert } from "./alerts-engine";

const backgroundLocationTaskName = "background-location-alerts-task";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

TaskManager.defineTask(
  backgroundLocationTaskName,
  async ({ data, error }: { data: unknown; error: unknown }) => {
  if (error) {
    logAlert("Background location task error", error);
    return;
  }
  const locations = (data as any)?.locations;
  const firstLocation = locations && locations[0];
  if (!firstLocation) {
    return;
  }
  const coords = firstLocation.coords;
  const current = {
    latitude: coords.latitude,
    longitude: coords.longitude,
  };
  const items: RouteItem[] = await loadItems();
  const now = Date.now();
  const eligible = items.filter((item: RouteItem) =>
      item.alertEnabled &&
      item.status === "pending" &&
      typeof item.latitude === "number" &&
      typeof item.longitude === "number"
  );
  if (eligible.length === 0) {
    return;
  }
  const triggered = findTriggeredAlerts(eligible, current, now);
  if (triggered.length === 0) {
    return;
  }
  const updatedItems: RouteItem[] = items.map((item: RouteItem) => {
    const match = triggered.find((t: { itemId: string }) => t.itemId === item.id);
    if (!match) {
      return item;
    }
    return {
      ...item,
      lastAlertAt: now,
    };
  });
  await saveItems(updatedItems);
  for (const entry of triggered) {
    const item = updatedItems.find((i: RouteItem) => i.id === entry.itemId);
    if (!item) {
      continue;
    }
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: formatAlertTitle(item),
          body: formatAlertBody(item, entry.distanceKm),
          data: { itemId: item.id },
          sound: "default",
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: 1,
          channelId: "alerts",
        },
      });
      if (AppState.currentState === "active" && Platform.OS !== "web") {
        const pattern: number[] = [0, 250, 250, 250];
        Vibration.vibrate(pattern);
      }
      const historyEntry: AlertHistoryEntry = {
        id: generateId(),
        itemId: item.id,
        itemName: item.name,
        itemType: item.type,
        distanceKm: entry.distanceKm,
        createdAt: now,
      };
      await appendAlertHistoryEntry(historyEntry);
      logAlert("Background alert sent", historyEntry);
    } catch (e) {
      logAlert("Failed to schedule background alert", e);
    }
  }
  }
);

interface RouteContextValue {
  items: RouteItem[];
  isLoading: boolean;
  filter: FilterType;
  setFilter: (f: FilterType) => void;
  showCompleted: boolean;
  setShowCompleted: (v: boolean) => void;
  addItem: (item: Omit<RouteItem, "id" | "createdAt" | "order" | "status" | "completedAt">) => void;
  updateItem: (id: string, updates: Partial<RouteItem>) => void;
  deleteItem: (id: string) => void;
  toggleComplete: (id: string) => void;
  toggleAlert: (id: string) => void;
  reorderItems: (fromIndex: number, toIndex: number) => void;
  filteredItems: RouteItem[];
  totalFee: number;
  pendingFee: number;
  collectedFee: number;
  getDaySummary: () => DaySummary;
  clearCompleted: () => void;
  undoClearCompleted: () => void;
  canUndoClear: boolean;
}

const RouteContext = createContext<RouteContextValue | null>(null);

export function RouteProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<RouteItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>("all");
  const [showCompleted, setShowCompleted] = useState(false);
  const foregroundWatcherRef = useRef<Location.LocationSubscription | null>(null);
  const [lastCleared, setLastCleared] = useState<RouteItem[] | null>(null);
  const [lastClearedAt, setLastClearedAt] = useState<number | null>(null);

  useEffect(() => {
    loadItems().then((loaded) => {
      setItems(loaded);
      setIsLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!isLoading) {
      saveItems(items);
    }
  }, [items, isLoading]);

  useEffect(() => {
    if (Platform.OS === "web") {
      return;
    }
    Notifications.getPermissionsAsync().then(async (perm) => {
      if (!perm.granted) {
        await Notifications.requestPermissionsAsync();
      }
    });
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state: string) => {
      if (state === "active") {
        loadItems().then((stored) => {
          setItems(stored);
          logAlert("Synced items from storage after foreground");
        });
      }
    });
    return () => {
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (Platform.OS !== "android") {
      return;
    }
    Notifications.setNotificationChannelAsync("alerts", {
      name: "Canh bao lo trinh",
      importance: Notifications.AndroidImportance.HIGH,
      sound: "default",
      vibrationPattern: [0, 250, 250, 250],
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
  }, []);

  useEffect(() => {
    if (Platform.OS === "web") {
      return;
    }
    const isExpoGo = Constants.appOwnership === "expo";
    if (isExpoGo) {
      logAlert("Skipping background location in Expo Go");
      return;
    }
    const hasActiveAlerts = items.some(
      (item: RouteItem) =>
        item.alertEnabled &&
        item.status === "pending" &&
        typeof item.latitude === "number" &&
        typeof item.longitude === "number"
    );
    const manageTask = async () => {
      if (!hasActiveAlerts) {
        const started = await Location.hasStartedLocationUpdatesAsync(backgroundLocationTaskName);
        if (started) {
          await Location.stopLocationUpdatesAsync(backgroundLocationTaskName);
          logAlert("Stopped background location updates");
        }
        return;
      }
      const foreground = await Location.getForegroundPermissionsAsync();
      if (foreground.status !== "granted") {
        logAlert("Foreground location permission not granted");
        return;
      }
      const background = await Location.getBackgroundPermissionsAsync();
      if (background.status !== "granted") {
        const requested = await Location.requestBackgroundPermissionsAsync();
        if (requested.status !== "granted") {
          logAlert("Background location permission denied");
          return;
        }
      }
      const started = await Location.hasStartedLocationUpdatesAsync(backgroundLocationTaskName);
      if (!started) {
        const minRadius = items
          .filter(
            (item: RouteItem) =>
              item.alertEnabled &&
              item.status === "pending" &&
              typeof item.latitude === "number" &&
              typeof item.longitude === "number" &&
              typeof item.alertRadius === "number"
          )
          .reduce<number>((acc, item) => (acc === 0 ? item.alertRadius : Math.min(acc, item.alertRadius)), 0);
        const distanceInterval = minRadius && minRadius <= 2 ? 150 : 300;
        const timeInterval = minRadius && minRadius <= 2 ? 30000 : 60000;
        await Location.startLocationUpdatesAsync(backgroundLocationTaskName, {
          accuracy: Location.Accuracy.Balanced,
          distanceInterval,
          timeInterval,
          pausesUpdatesAutomatically: true,
          showsBackgroundLocationIndicator: true,
          foregroundService: {
            notificationTitle: "Canh bao lo trinh",
            notificationBody: "He thong dang theo doi vi tri de canh bao.",
            notificationColor: "#FF6B35",
          },
        });
        logAlert("Started background location updates");
      }
    };
    manageTask();
  }, [items]);

  useEffect(() => {
    if (Platform.OS === "web") {
      return;
    }
    const isExpoGo = Constants.appOwnership === "expo";
    if (!isExpoGo) {
      return;
    }
    const hasActiveAlerts = items.some(
      (item: RouteItem) =>
        item.alertEnabled &&
        item.status === "pending" &&
        typeof item.latitude === "number" &&
        typeof item.longitude === "number"
    );
    const startForegroundWatcher = async () => {
      if (!hasActiveAlerts) {
        if (foregroundWatcherRef.current) {
          foregroundWatcherRef.current.remove();
          foregroundWatcherRef.current = null;
          logAlert("Stopped foreground watcher");
        }
        return;
      }
      const fg = await Location.getForegroundPermissionsAsync();
      if (fg.status !== "granted") {
        return;
      }
      if (foregroundWatcherRef.current) {
        return;
      }
      const watcher = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          distanceInterval: 100,
          timeInterval: 30000,
        },
        async (loc) => {
          const current = {
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
          };
          const now = Date.now();
          const eligible = items.filter(
            (item: RouteItem) =>
              item.alertEnabled &&
              item.status === "pending" &&
              typeof item.latitude === "number" &&
              typeof item.longitude === "number"
          );
          if (eligible.length === 0) {
            return;
          }
          const triggered = findTriggeredAlerts(eligible, current, now);
          if (triggered.length === 0) {
            return;
          }
          const updatedItems: RouteItem[] = items.map((item: RouteItem) => {
            const match = triggered.find((t: { itemId: string }) => t.itemId === item.id);
            if (!match) {
              return item;
            }
            return {
              ...item,
              lastAlertAt: now,
            };
          });
          await saveItems(updatedItems);
          for (const entry of triggered) {
            const item = updatedItems.find((i: RouteItem) => i.id === entry.itemId);
            if (!item) {
              continue;
            }
            try {
              await Notifications.scheduleNotificationAsync({
                content: {
                  title: formatAlertTitle(item),
                  body: formatAlertBody(item, entry.distanceKm),
                  data: { itemId: item.id },
                  sound: "default",
                },
                trigger: null,
              });
              if (AppState.currentState === "active") {
                await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              }
              const historyEntry: AlertHistoryEntry = {
                id: generateId(),
                itemId: item.id,
                itemName: item.name,
                itemType: item.type,
                distanceKm: entry.distanceKm,
                createdAt: now,
              };
              await appendAlertHistoryEntry(historyEntry);
              logAlert("Foreground alert sent", historyEntry);
            } catch (e) {
              logAlert("Failed to schedule foreground alert", e);
            }
          }
        }
      );
      foregroundWatcherRef.current = watcher;
      logAlert("Started foreground watcher");
    };
    startForegroundWatcher();
    return () => {
      if (foregroundWatcherRef.current) {
        foregroundWatcherRef.current.remove();
        foregroundWatcherRef.current = null;
      }
    };
  }, [items]);

  const addItem = useCallback((item: Omit<RouteItem, "id" | "createdAt" | "order" | "status" | "completedAt">) => {
    setItems((prev) => {
      const newItem: RouteItem = {
        ...item,
        id: generateId(),
        status: "pending",
        createdAt: Date.now(),
        order: prev.length,
      };
      return [...prev, newItem];
    });
  }, []);

  const updateItem = useCallback((id: string, updates: Partial<RouteItem>) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...updates } : item)));
  }, []);

  const deleteItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toggleComplete = useCallback((id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: item.status === "completed" ? "pending" : "completed",
              completedAt: item.status === "completed" ? undefined : Date.now(),
            }
          : item
      )
    );
  }, []);

  const toggleAlert = useCallback((id: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, alertEnabled: !item.alertEnabled } : item))
    );
  }, []);

  const reorderItems = useCallback((fromIndex: number, toIndex: number) => {
    setItems((prev) => {
      const newItems = [...prev];
      const [moved] = newItems.splice(fromIndex, 1);
      newItems.splice(toIndex, 0, moved);
      return newItems.map((item, idx) => ({ ...item, order: idx }));
    });
  }, []);

  const clearCompleted = useCallback(() => {
    setItems((prev) => {
      const cleared = prev.filter((i) => i.status === "completed");
      setLastCleared(cleared);
      setLastClearedAt(Date.now());
      return prev.filter((item) => item.status !== "completed");
    });
  }, []);

  const undoClearCompleted = useCallback(() => {
    if (!lastCleared || !lastClearedAt) return;
    const withinWindow = Date.now() - lastClearedAt < 15000;
    if (!withinWindow) {
      setLastCleared(null);
      setLastClearedAt(null);
      return;
    }
    setItems((prev) => {
      const maxOrder = prev.reduce((m, i) => Math.max(m, i.order), 0);
      const restored = lastCleared.map((i, idx) => ({ ...i, order: maxOrder + idx + 1 }));
      setLastCleared(null);
      setLastClearedAt(null);
      return [...prev, ...restored];
    });
  }, [lastCleared, lastClearedAt]);

  const canUndoClear = useMemo(() => {
    if (!lastClearedAt || !lastCleared) return false;
    return Date.now() - lastClearedAt < 15000;
  }, [lastClearedAt, lastCleared]);

  const filteredItems = useMemo(() => {
    let result = items;
    if (filter !== "all") {
      result = result.filter((item) => item.type === filter);
    }
    if (!showCompleted) {
      result = result.filter((item) => item.status !== "completed");
    }
    return result.sort((a, b) => a.order - b.order);
  }, [items, filter, showCompleted]);

  const totalFee = useMemo(() => items.reduce((sum, item) => sum + item.fee, 0), [items]);
  const pendingFee = useMemo(
    () => items.filter((i) => i.status === "pending").reduce((sum, item) => sum + item.fee, 0),
    [items]
  );
  const collectedFee = useMemo(
    () => items.filter((i) => i.status === "completed").reduce((sum, item) => sum + item.fee, 0),
    [items]
  );

  const getDaySummary = useCallback((): DaySummary => {
    const today = new Date().toLocaleDateString("vi-VN");
    const todayItems = items;
    const completed = todayItems.filter((i) => i.status === "completed");
    const cargo = todayItems.filter((i) => i.type === "cargo");
    const passengers = todayItems.filter((i) => i.type === "passenger");
    return {
      date: today,
      totalItems: todayItems.length,
      completedItems: completed.length,
      totalCargo: cargo.length,
      completedCargo: cargo.filter((i) => i.status === "completed").length,
      totalPassengers: passengers.length,
      completedPassengers: passengers.filter((i) => i.status === "completed").length,
      totalFeeCollected: collectedFee,
      totalFeeExpected: totalFee,
    };
  }, [items, collectedFee, totalFee]);

  const value = useMemo(
    () => ({
      items,
      isLoading,
      filter,
      setFilter,
      showCompleted,
      setShowCompleted,
      addItem,
      updateItem,
      deleteItem,
      toggleComplete,
      toggleAlert,
      reorderItems,
      filteredItems,
      totalFee,
      pendingFee,
      collectedFee,
      getDaySummary,
      clearCompleted,
      undoClearCompleted,
      canUndoClear,
    }),
    [items, isLoading, filter, showCompleted, filteredItems, totalFee, pendingFee, collectedFee, addItem, updateItem, deleteItem, toggleComplete, toggleAlert, reorderItems, getDaySummary, clearCompleted, undoClearCompleted, canUndoClear]
  );

  return <RouteContext.Provider value={value}>{children}</RouteContext.Provider>;
}

export function useRoute() {
  const ctx = useContext(RouteContext);
  if (!ctx) throw new Error("useRoute must be used within RouteProvider");
  return ctx;
}
