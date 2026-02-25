import type { Express, Request, Response } from "express";
import { createServer, type Server } from "node:http";
import { DailyReport } from "@/lib/types";

export async function registerRoutes(app: Express): Promise<Server> {
  const reports = new Map<string, DailyReport>();
  const cache = new Map<string, DailyReport>();
  const maxCache = 50;
  const retentionDays = 180;

  function putCache(key: string, value: DailyReport) {
    cache.set(key, value);
    if (cache.size > maxCache) {
      const firstKey = cache.keys().next().value as string | undefined;
      if (firstKey) {
        cache.delete(firstKey);
      }
    }
  }

  function pruneRetention() {
    const cutoff = Date.now() - retentionDays * 24 * 60 * 60 * 1000;
    for (const [k, v] of reports.entries()) {
      const t = v.meta.generatedAt;
      if (t < cutoff) {
        reports.delete(k);
      }
    }
  }

  app.get("/api/reports/:date", (req: Request, res: Response) => {
    const dateISO = String(req.params.date);
    const cached = cache.get(dateISO);
    if (cached) {
      return res.json(cached);
    }
    const report = reports.get(dateISO);
    if (!report) {
      return res.status(404).json({ message: "Not found" });
    }
    putCache(dateISO, report);
    return res.json(report);
  });

  app.get("/api/reports", (req: Request, res: Response) => {
    const offset = parseInt(String(req.query.offset ?? "0"), 10);
    const limit = Math.min(parseInt(String(req.query.limit ?? "20"), 10), 100);
    const type = String(req.query.type ?? "all");
    const minFee = req.query.minFee ? parseInt(String(req.query.minFee), 10) : undefined;
    const maxFee = req.query.maxFee ? parseInt(String(req.query.maxFee), 10) : undefined;
    const hasAlerts = req.query.hasAlerts ? String(req.query.hasAlerts) === "true" : undefined;
    const dateFrom = req.query.dateFrom ? String(req.query.dateFrom) : undefined;
    const dateTo = req.query.dateTo ? String(req.query.dateTo) : undefined;
    const list = Array.from(reports.values()).sort((a, b) =>
      a.dateISO < b.dateISO ? 1 : -1,
    );
    let filtered =
      type === "cargo"
        ? list.filter((r) => r.cargoItems > 0)
        : type === "passenger"
        ? list.filter((r) => r.passengerItems > 0)
        : list;
    if (typeof minFee === "number" && !Number.isNaN(minFee)) {
      filtered = filtered.filter((r) => r.summary.totalFeeExpected >= minFee);
    }
    if (typeof maxFee === "number" && !Number.isNaN(maxFee)) {
      filtered = filtered.filter((r) => r.summary.totalFeeExpected <= maxFee);
    }
    if (typeof hasAlerts === "boolean") {
      filtered = filtered.filter((r) => (hasAlerts ? r.alertCount > 0 : r.alertCount === 0));
    }
    if (dateFrom) {
      filtered = filtered.filter((r) => r.dateISO >= dateFrom);
    }
    if (dateTo) {
      filtered = filtered.filter((r) => r.dateISO <= dateTo);
    }
    const total = filtered.length;
    const paged = filtered.slice(offset, offset + limit);
    res.json({ total, offset, limit, items: paged });
  });

  app.post("/api/reports", (req: Request, res: Response) => {
    const input = req.body as DailyReport;
    if (!input?.dateISO || !input?.summary) {
      return res.status(400).json({ message: "Invalid payload" });
    }
    reports.set(input.dateISO, input);
    pruneRetention();
    putCache(input.dateISO, input);
    return res.status(201).json({ ok: true });
  });

  app.get("/api/reports/:date/export", (req: Request, res: Response) => {
    const dateISO = String(req.params.date);
    const format = String(req.query.format ?? "csv").toLowerCase();
    const report = reports.get(dateISO);
    if (!report) {
      return res.status(404).json({ message: "Not found" });
    }
    if (format === "csv" || format === "excel") {
      const rows = [
        ["Date", report.dateISO],
        ["GeneratedAt", new Date(report.meta.generatedAt).toISOString()],
        ["TotalItems", String(report.summary.totalItems)],
        ["CompletedItems", String(report.summary.completedItems)],
        ["Cargo", String(report.summary.totalCargo)],
        ["Passengers", String(report.summary.totalPassengers)],
        ["TotalFeeCollected", String(report.summary.totalFeeCollected)],
        ["TotalFeeExpected", String(report.summary.totalFeeExpected)],
        ["Alerts", String(report.alertCount)],
      ];
      const csv = rows.map((r) => r.join(",")).join("\n");
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", `attachment; filename="report-${dateISO}.csv"`);
      return res.send(csv);
    }
    return res.status(400).json({ message: "Unsupported format" });
  });

  const httpServer = createServer(app);

  return httpServer;
}
