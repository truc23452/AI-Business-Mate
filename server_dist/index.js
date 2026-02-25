// server/index.ts
import express from "express";

// server/routes.ts
import { createServer } from "node:http";
async function registerRoutes(app2) {
  const reports = /* @__PURE__ */ new Map();
  const cache = /* @__PURE__ */ new Map();
  const maxCache = 50;
  const retentionDays = 180;
  function putCache(key, value) {
    cache.set(key, value);
    if (cache.size > maxCache) {
      const firstKey = cache.keys().next().value;
      if (firstKey) {
        cache.delete(firstKey);
      }
    }
  }
  function pruneRetention() {
    const cutoff = Date.now() - retentionDays * 24 * 60 * 60 * 1e3;
    for (const [k, v] of reports.entries()) {
      const t = v.meta.generatedAt;
      if (t < cutoff) {
        reports.delete(k);
      }
    }
  }
  app2.get("/api/reports/:date", (req, res) => {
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
  app2.get("/api/reports", (req, res) => {
    const offset = parseInt(String(req.query.offset ?? "0"), 10);
    const limit = Math.min(parseInt(String(req.query.limit ?? "20"), 10), 100);
    const type = String(req.query.type ?? "all");
    const list = Array.from(reports.values()).sort(
      (a, b) => a.dateISO < b.dateISO ? 1 : -1
    );
    const filtered = type === "cargo" ? list.filter((r) => r.cargoItems > 0) : type === "passenger" ? list.filter((r) => r.passengerItems > 0) : list;
    const total = filtered.length;
    const paged = filtered.slice(offset, offset + limit);
    res.json({ total, offset, limit, items: paged });
  });
  app2.post("/api/reports", (req, res) => {
    const input = req.body;
    if (!input?.dateISO || !input?.summary) {
      return res.status(400).json({ message: "Invalid payload" });
    }
    reports.set(input.dateISO, input);
    pruneRetention();
    putCache(input.dateISO, input);
    return res.status(201).json({ ok: true });
  });
  app2.get("/api/reports/:date/export", (req, res) => {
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
        ["Alerts", String(report.alertCount)]
      ];
      const csv = rows.map((r) => r.join(",")).join("\n");
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", `attachment; filename="report-${dateISO}.csv"`);
      return res.send(csv);
    }
    return res.status(400).json({ message: "Unsupported format" });
  });
  const httpServer = createServer(app2);
  return httpServer;
}

// server/index.ts
import * as fs from "fs";
import * as path from "path";
var app = express();
var log = console.log;
function setupCors(app2) {
  app2.use((req, res, next) => {
    const origins = /* @__PURE__ */ new Set();
    if (process.env.REPLIT_DEV_DOMAIN) {
      origins.add(`https://${process.env.REPLIT_DEV_DOMAIN}`);
    }
    if (process.env.REPLIT_DOMAINS) {
      process.env.REPLIT_DOMAINS.split(",").forEach((d) => {
        origins.add(`https://${d.trim()}`);
      });
    }
    const origin = req.header("origin");
    const isLocalhost = origin?.startsWith("http://localhost:") || origin?.startsWith("http://127.0.0.1:");
    if (origin && (origins.has(origin) || isLocalhost)) {
      res.header("Access-Control-Allow-Origin", origin);
      res.header(
        "Access-Control-Allow-Methods",
        "GET, POST, PUT, DELETE, OPTIONS"
      );
      res.header("Access-Control-Allow-Headers", "Content-Type");
      res.header("Access-Control-Allow-Credentials", "true");
    }
    if (req.method === "OPTIONS") {
      return res.sendStatus(200);
    }
    next();
  });
}
function setupBodyParsing(app2) {
  app2.use(
    express.json({
      verify: (req, _res, buf) => {
        req.rawBody = buf;
      }
    })
  );
  app2.use(express.urlencoded({ extended: false }));
}
function setupRequestLogging(app2) {
  app2.use((req, res, next) => {
    const start = Date.now();
    const path2 = req.path;
    let capturedJsonResponse = void 0;
    const originalResJson = res.json;
    res.json = function(bodyJson, ...args) {
      capturedJsonResponse = bodyJson;
      return originalResJson.apply(res, [bodyJson, ...args]);
    };
    res.on("finish", () => {
      if (!path2.startsWith("/api")) return;
      const duration = Date.now() - start;
      let logLine = `${req.method} ${path2} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }
      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "\u2026";
      }
      log(logLine);
    });
    next();
  });
}
function getAppName() {
  try {
    const appJsonPath = path.resolve(process.cwd(), "app.json");
    const appJsonContent = fs.readFileSync(appJsonPath, "utf-8");
    const appJson = JSON.parse(appJsonContent);
    return appJson.expo?.name || "App Landing Page";
  } catch {
    return "App Landing Page";
  }
}
function serveExpoManifest(platform, res) {
  const manifestPath = path.resolve(
    process.cwd(),
    "static-build",
    platform,
    "manifest.json"
  );
  if (!fs.existsSync(manifestPath)) {
    return res.status(404).json({ error: `Manifest not found for platform: ${platform}` });
  }
  res.setHeader("expo-protocol-version", "1");
  res.setHeader("expo-sfv-version", "0");
  res.setHeader("content-type", "application/json");
  const manifest = fs.readFileSync(manifestPath, "utf-8");
  res.send(manifest);
}
function serveLandingPage({
  req,
  res,
  landingPageTemplate,
  appName
}) {
  const forwardedProto = req.header("x-forwarded-proto");
  const protocol = forwardedProto || req.protocol || "https";
  const forwardedHost = req.header("x-forwarded-host");
  const host = forwardedHost || req.get("host");
  const baseUrl = `${protocol}://${host}`;
  const expsUrl = `${host}`;
  log(`baseUrl`, baseUrl);
  log(`expsUrl`, expsUrl);
  const html = landingPageTemplate.replace(/BASE_URL_PLACEHOLDER/g, baseUrl).replace(/EXPS_URL_PLACEHOLDER/g, expsUrl).replace(/APP_NAME_PLACEHOLDER/g, appName);
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.status(200).send(html);
}
function configureExpoAndLanding(app2) {
  const templatePath = path.resolve(
    process.cwd(),
    "server",
    "templates",
    "landing-page.html"
  );
  const landingPageTemplate = fs.readFileSync(templatePath, "utf-8");
  const appName = getAppName();
  log("Serving static Expo files with dynamic manifest routing");
  app2.use((req, res, next) => {
    if (req.path.startsWith("/api")) {
      return next();
    }
    if (req.path !== "/" && req.path !== "/manifest") {
      return next();
    }
    const platform = req.header("expo-platform");
    if (platform && (platform === "ios" || platform === "android")) {
      return serveExpoManifest(platform, res);
    }
    if (req.path === "/") {
      return serveLandingPage({
        req,
        res,
        landingPageTemplate,
        appName
      });
    }
    next();
  });
  app2.use("/assets", express.static(path.resolve(process.cwd(), "assets")));
  app2.use(express.static(path.resolve(process.cwd(), "static-build")));
  log("Expo routing: Checking expo-platform header on / and /manifest");
}
function setupErrorHandler(app2) {
  app2.use((err, _req, res, next) => {
    const error = err;
    const status = error.status || error.statusCode || 500;
    const message = error.message || "Internal Server Error";
    console.error("Internal Server Error:", err);
    if (res.headersSent) {
      return next(err);
    }
    return res.status(status).json({ message });
  });
}
(async () => {
  setupCors(app);
  setupBodyParsing(app);
  setupRequestLogging(app);
  configureExpoAndLanding(app);
  const server = await registerRoutes(app);
  setupErrorHandler(app);
  const port = parseInt(process.env.PORT || "5000", 10);
  server.listen(
    {
      port,
      host: "0.0.0.0",
      reusePort: true
    },
    () => {
      log(`express server serving on port ${port}`);
    }
  );
})();
