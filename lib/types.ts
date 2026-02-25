export type ItemType = "cargo" | "passenger";

export type ItemStatus = "pending" | "completed";

export interface RouteItem {
  id: string;
  type: ItemType;
  name: string;
  recipientOrSeat: string;
  phone: string;
  phoneSender: string;
  fee: number;
  pickupAddress: string;
  deliveryAddress: string;
  notes: string;
  status: ItemStatus;
  alertEnabled: boolean;
  alertRadius: number;
  pickupLatitude?: number;
  pickupLongitude?: number;
  latitude?: number;
  longitude?: number;
  lastAlertAt?: number;
  createdAt: number;
  completedAt?: number;
  order: number;
}

export interface DaySummary {
  date: string;
  totalItems: number;
  completedItems: number;
  totalCargo: number;
  completedCargo: number;
  totalPassengers: number;
  completedPassengers: number;
  totalFeeCollected: number;
  totalFeeExpected: number;
}

export interface AlertHistoryEntry {
  id: string;
  itemId: string;
  itemName: string;
  itemType: ItemType;
  distanceKm: number;
  createdAt: number;
}

export interface SavedLocation {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
  usageCount: number;
  lastUsedAt: number;
}

export interface DailyReportMeta {
  generatedAt: number;
  notes?: string;
}

export interface DailyReport {
  dateISO: string;
  summary: DaySummary;
  alertCount: number;
  cargoItems: number;
  passengerItems: number;
  meta: DailyReportMeta;
}

export type FilterType = "all" | "cargo" | "passenger";
