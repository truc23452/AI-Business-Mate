import express from "express";
import request from "supertest";
import { registerRoutes } from "./routes";
import { DailyReport, DaySummary } from "@/lib/types";

function makeSummary(): DaySummary {
  return {
    date: "2026-02-25",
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

describe("reports API", () => {
  let app: express.Express;

  beforeEach(async () => {
    app = express();
    app.use(express.json());
    await registerRoutes(app);
  });

  it("POST /api/reports upserts report", async () => {
    const report = makeReport("2026-02-25");
    const res = await request(app).post("/api/reports").send(report);
    expect(res.status).toBe(201);
    expect(res.body.ok).toBe(true);
  });

  it("GET /api/reports/:date returns report", async () => {
    const report = makeReport("2026-02-24");
    await request(app).post("/api/reports").send(report).expect(201);
    const res = await request(app).get("/api/reports/2026-02-24");
    expect(res.status).toBe(200);
    expect(res.body.dateISO).toBe("2026-02-24");
    expect(res.body.summary.totalItems).toBe(10);
  });

  it("GET /api/reports supports pagination and filtering", async () => {
    await request(app).post("/api/reports").send(makeReport("2026-02-20"));
    await request(app).post("/api/reports").send(makeReport("2026-02-21"));
    const res = await request(app).get("/api/reports?offset=0&limit=1&type=all");
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBe(1);
    expect(res.body.total).toBeGreaterThanOrEqual(2);
  });

  it("GET /api/reports/:date/export returns CSV", async () => {
    const date = "2026-02-22";
    await request(app).post("/api/reports").send(makeReport(date));
    const res = await request(app).get(`/api/reports/${date}/export?format=csv`);
    expect(res.status).toBe(200);
    expect(res.header["content-type"]).toContain("text/csv");
    expect(res.text).toContain(date);
  });
});
