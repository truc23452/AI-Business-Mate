import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode, useCallback } from "react";
import { RouteItem, ItemType, FilterType, DaySummary } from "./types";
import { loadItems, saveItems, generateId } from "./storage";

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
}

const RouteContext = createContext<RouteContextValue | null>(null);

export function RouteProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<RouteItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>("all");
  const [showCompleted, setShowCompleted] = useState(false);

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
    setItems((prev) => prev.filter((item) => item.status !== "completed"));
  }, []);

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
    }),
    [items, isLoading, filter, showCompleted, filteredItems, totalFee, pendingFee, collectedFee, addItem, updateItem, deleteItem, toggleComplete, toggleAlert, reorderItems, getDaySummary, clearCompleted]
  );

  return <RouteContext.Provider value={value}>{children}</RouteContext.Provider>;
}

export function useRoute() {
  const ctx = useContext(RouteContext);
  if (!ctx) throw new Error("useRoute must be used within RouteProvider");
  return ctx;
}
