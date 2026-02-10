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
  latitude?: number;
  longitude?: number;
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

export type FilterType = "all" | "cargo" | "passenger";
