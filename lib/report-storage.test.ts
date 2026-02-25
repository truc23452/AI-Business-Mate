import { loadDailyReports, saveDailyReports, upsertDailyReport } from "./storage";
import { DailyReport, DaySummary } from "./types";

jest.mock("@react-native-async-storage/async-storage", () => {
  let store: Record<string, string> = {};
  return {
    setItem: async (key: string, value: string) => {
      store[key] = value;
    },
    getItem: async (key: string) => {
      return store[key] ?? null;
    },
    removeItem: async (key: string) => {
      delete store[key];
    },
    clear: async () => {
      store = {};
    },
  };
});

function makeSummary(): DaySummary {
  return {
    date: new Date().toLocaleDateString("vi-VN"),
    totalItems: 10,
    completedItems: 6,
    totalCargo: 4,
    completedCargo: 2,
    totalPassengers: 6,
    completedPassengers: 4,
    totalFeeCollected: 1000000,
    totalFeeExpected: 1500000,
  };
}

function makeReport(dateISO: string): DailyReport {
  return {
    dateISO,
    summary: makeSummary(),
    alertCount: 3,
    cargoItems: 4,
    passengerItems: 6,
    meta: { generatedAt: Date.now() },
  };
}

describe("daily reports storage", () => {
  it("saves and loads daily reports", async () => {
    const r1 = makeReport("2026-02-24");
    const r2 = makeReport("2026-02-23");
    await saveDailyReports([r1, r2]);
    const loaded = await loadDailyReports();
    expect(loaded.length).toBe(2);
    expect(loaded[0].dateISO).toBe("2026-02-24");
  });

  it("upserts and trims to retention window", async () => {
    const reports: DailyReport[] = [];
    for (let i = 0; i < 95; i++) {
      const d = new Date(2026, 0, 1);
      d.setDate(d.getDate() + i);
      reports.push(makeReport(d.toISOString().slice(0, 10)));
    }
    for (const r of reports) {
      await upsertDailyReport(r);
    }
    const loaded = await loadDailyReports();
    expect(loaded.length).toBeLessThanOrEqual(90);
  });
})
