import AsyncStorage from "@react-native-async-storage/async-storage";
import { RouteItem } from "./types";

const ITEMS_KEY = "@busmate_items";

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

export function generateId(): string {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}
