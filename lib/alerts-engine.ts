import { RouteItem } from "./types";

export interface LocationPoint {
  latitude: number;
  longitude: number;
}

export interface AlertCheckResult {
  itemId: string;
  distanceKm: number;
}

function cooldownMinutesForRadius(radiusKm: number): number {
  if (radiusKm <= 1) return 3;
  if (radiusKm <= 2) return 4;
  if (radiusKm <= 5) return 5;
  if (radiusKm <= 10) return 7;
  return 5;
}
const innerRadiusRatio = 0.95;

export function haversineDistanceKm(a: LocationPoint, b: LocationPoint): number {
  const earthRadiusKm = 6371;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const h =
    sinDLat * sinDLat +
    sinDLon * sinDLon * Math.cos(lat1) * Math.cos(lat2);
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return earthRadiusKm * c;
}

function toRad(value: number): number {
  return (value * Math.PI) / 180;
}

export function shouldTriggerAlert(
  item: RouteItem,
  current: LocationPoint,
  now: number
): boolean {
  if (!item.alertEnabled) {
    return false;
  }
  if (item.status !== "pending") {
    return false;
  }
  if (typeof item.latitude !== "number" || typeof item.longitude !== "number") {
    return false;
  }
  if (!item.alertRadius || item.alertRadius <= 0) {
    return false;
  }
  const target = {
    latitude: item.latitude,
    longitude: item.longitude,
  };
  const distanceKm = haversineDistanceKm(current, target);
  const innerRadius = item.alertRadius * innerRadiusRatio;
  if (distanceKm > innerRadius) {
    return false;
  }
  if (item.lastAlertAt) {
    const minutesSince = (now - item.lastAlertAt) / 60000;
    const minRepeat = cooldownMinutesForRadius(item.alertRadius);
    if (minutesSince < minRepeat) {
      return false;
    }
  }
  return true;
}

export function findTriggeredAlerts(
  items: RouteItem[],
  current: LocationPoint,
  now: number
): AlertCheckResult[] {
  const results: AlertCheckResult[] = [];
  for (const item of items) {
    if (
      typeof item.latitude === "number" &&
      typeof item.longitude === "number" &&
      shouldTriggerAlert(item, current, now)
    ) {
      const distanceKm = haversineDistanceKm(current, {
        latitude: item.latitude,
        longitude: item.longitude,
      });
      results.push({ itemId: item.id, distanceKm });
    }
  }
  return results;
}

export function formatAlertTitle(item: RouteItem): string {
  if (item.type === "cargo") {
    return "Sap den diem giao hang";
  }
  return "Sap den diem tra khach";
}

export function formatAlertBody(
  item: RouteItem,
  distanceKm: number
): string {
  let distanceText: string;
  if (distanceKm < 1) {
    const meters = Math.round(distanceKm * 1000);
    distanceText = meters + "m";
  } else {
    const rounded = distanceKm.toFixed(1).replace(/\.0$/, "");
    distanceText = rounded + "km";
  }
  return item.name + " con khoang " + distanceText;
}

export function logAlert(message: string, data?: unknown): void {
  if (data !== undefined) {
    console.log("[Alert]", message, data);
  } else {
    console.log("[Alert]", message);
  }
}
