import { findTriggeredAlerts, haversineDistanceKm } from "./alerts-engine";
import { RouteItem } from "./types";

function createItem(overrides: Partial<RouteItem> = {}): RouteItem {
  return {
    id: overrides.id ?? "1",
    type: overrides.type ?? "cargo",
    name: overrides.name ?? "Test",
    recipientOrSeat: overrides.recipientOrSeat ?? "",
    phone: overrides.phone ?? "",
    phoneSender: overrides.phoneSender ?? "",
    fee: overrides.fee ?? 0,
    pickupAddress: overrides.pickupAddress ?? "",
    deliveryAddress: overrides.deliveryAddress ?? "",
    notes: overrides.notes ?? "",
    status: overrides.status ?? "pending",
    alertEnabled: overrides.alertEnabled ?? true,
    alertRadius: overrides.alertRadius ?? 1,
    latitude: overrides.latitude ?? 10,
    longitude: overrides.longitude ?? 106,
    lastAlertAt: overrides.lastAlertAt,
    createdAt: overrides.createdAt ?? Date.now(),
    completedAt: overrides.completedAt,
    order: overrides.order ?? 0,
  };
}

describe("haversineDistanceKm", () => {
  it("returns zero for identical points", () => {
    const a = { latitude: 10, longitude: 20 };
    const b = { latitude: 10, longitude: 20 };
    const d = haversineDistanceKm(a, b);
    expect(d).toBeCloseTo(0, 5);
  });

  it("returns positive distance for different points", () => {
    const a = { latitude: 10, longitude: 20 };
    const b = { latitude: 11, longitude: 21 };
    const d = haversineDistanceKm(a, b);
    expect(d).toBeGreaterThan(0);
  });
});

describe("findTriggeredAlerts", () => {
  it("triggers when within radius and pending", () => {
    const now = Date.now();
    const item = createItem({
      id: "a",
      alertRadius: 5,
      latitude: 10,
      longitude: 20,
    });
    const current = { latitude: 10.01, longitude: 20.01 };
    const result = findTriggeredAlerts([item], current, now);
    expect(result.length).toBe(1);
    expect(result[0].itemId).toBe("a");
  });

  it("does not trigger when outside radius", () => {
    const now = Date.now();
    const item = createItem({
      id: "a",
      alertRadius: 1,
      latitude: 10,
      longitude: 20,
    });
    const far = { latitude: 20, longitude: 30 };
    const result = findTriggeredAlerts([item], far, now);
    expect(result.length).toBe(0);
  });

  it("respects cooldown based on lastAlertAt", () => {
    const now = Date.now();
    const fiveMinutesAgo = now - 4 * 60 * 1000;
    const item = createItem({
      id: "a",
      alertRadius: 5,
      latitude: 10,
      longitude: 20,
      lastAlertAt: fiveMinutesAgo,
    });
    const current = { latitude: 10.01, longitude: 20.01 };
    const result = findTriggeredAlerts([item], current, now);
    expect(result.length).toBe(0);
  });
}
);

