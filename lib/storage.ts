import AsyncStorage from "@react-native-async-storage/async-storage";
import { AlertHistoryEntry, DailyReport, RouteItem, SavedLocation } from "./types";

const ITEMS_KEY = "@busmate_items";
const ALERT_HISTORY_KEY = "@busmate_alert_history";
const SAVED_LOCATIONS_KEY = "@busmate_saved_locations";
const DAILY_REPORTS_KEY = "@busmate_daily_reports";

export async function loadItems(): Promise<RouteItem[]> {
  try {
    const data = await AsyncStorage.getItem(ITEMS_KEY);
    if (data) {
      return JSON.parse(data);
    }
    return [];
  } catch {
    return [];
  }
}

export async function saveItems(items: RouteItem[]): Promise<void> {
  try {
    await AsyncStorage.setItem(ITEMS_KEY, JSON.stringify(items));
  } catch (e) {
    console.error("Failed to save items", e);
  }
}

export async function loadAlertHistory(): Promise<AlertHistoryEntry[]> {
  try {
    const data = await AsyncStorage.getItem(ALERT_HISTORY_KEY);
    if (data) {
      return JSON.parse(data);
    }
    return [];
  } catch {
    return [];
  }
}

export async function appendAlertHistoryEntry(entry: AlertHistoryEntry): Promise<void> {
  try {
    const existing = await loadAlertHistory();
    const merged = [...existing, entry];
    const maxEntries = 100;
    const trimmed =
      merged.length > maxEntries ? merged.slice(merged.length - maxEntries) : merged;
    await AsyncStorage.setItem(ALERT_HISTORY_KEY, JSON.stringify(trimmed));
  } catch (e) {
    console.error("Failed to append alert history", e);
  }
}

export async function loadSavedLocations(): Promise<SavedLocation[]> {
  try {
    const data = await AsyncStorage.getItem(SAVED_LOCATIONS_KEY);
    if (data) {
      return JSON.parse(data);
    }
    return [];
  } catch {
    return [];
  }
}

export async function saveSavedLocations(locations: SavedLocation[]): Promise<void> {
  try {
    await AsyncStorage.setItem(SAVED_LOCATIONS_KEY, JSON.stringify(locations));
  } catch (e) {
    console.error("Failed to save saved locations", e);
  }
}

export async function deleteSavedLocation(id: string): Promise<void> {
  try {
    const existing = await loadSavedLocations();
    const next = existing.filter((loc) => loc.id !== id);
    await saveSavedLocations(next);
  } catch (e) {
    console.error("Failed to delete saved location", e);
  }
}

export async function upsertSavedLocation(input: {
  label: string;
  latitude: number;
  longitude: number;
}): Promise<void> {
  const label = input.label.trim();
  if (!label) {
    return;
  }
  const lat = input.latitude;
  const lon = input.longitude;
  if (Number.isNaN(lat) || Number.isNaN(lon)) {
    return;
  }
  const existing = await loadSavedLocations();
  const normalized = label.toLowerCase();
  const epsilon = 0.0001;
  const now = Date.now();
  let updated = false;
  const next = existing.map((loc) => {
    const sameLabel = loc.label.toLowerCase() === normalized;
    const sameLat = Math.abs(loc.latitude - lat) < epsilon;
    const sameLon = Math.abs(loc.longitude - lon) < epsilon;
    if (sameLabel && sameLat && sameLon) {
      updated = true;
      return {
        ...loc,
        usageCount: loc.usageCount + 1,
        lastUsedAt: now,
      };
    }
    return loc;
  });
  const result = [...next];
  if (!updated) {
    const newLoc: SavedLocation = {
      id: generateId(),
      label,
      latitude: lat,
      longitude: lon,
      usageCount: 1,
      lastUsedAt: now,
    };
    result.push(newLoc);
  }
  const maxEntries = 50;
  const sorted = result.sort((a, b) => b.lastUsedAt - a.lastUsedAt);
  const trimmed = sorted.length > maxEntries ? sorted.slice(0, maxEntries) : sorted;
  await saveSavedLocations(trimmed);
}

export function generateId(): string {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

export async function loadDailyReports(): Promise<DailyReport[]> {
  try {
    const data = await AsyncStorage.getItem(DAILY_REPORTS_KEY);
    if (data) {
      return JSON.parse(data);
    }
    return [];
  } catch {
    return [];
  }
}

export async function saveDailyReports(reports: DailyReport[]): Promise<void> {
  try {
    await AsyncStorage.setItem(DAILY_REPORTS_KEY, JSON.stringify(reports));
  } catch (e) {
    console.error("Failed to save daily reports", e);
  }
}

export async function upsertDailyReport(report: DailyReport): Promise<void> {
  const existing = await loadDailyReports();
  const next = existing.filter((r) => r.dateISO !== report.dateISO);
  next.push(report);
  const sorted = next.sort((a, b) => (a.dateISO < b.dateISO ? 1 : -1));
  const maxEntries = 90;
  const trimmed = sorted.slice(0, maxEntries);
  await saveDailyReports(trimmed);
}
