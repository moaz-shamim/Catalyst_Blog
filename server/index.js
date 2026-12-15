/* eslint-env node */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { handleApiRequest } from "./apiHandler.js";

const PORT = Number(process.env.PORT || 4000);
const DIST_DIR = path.resolve(process.cwd(), "dist");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
};

function serveStatic(req, res) {
  if (!fs.existsSync(DIST_DIR)) {
    res.statusCode = 404;
    res.end("Not found");
    return;
  }

  const reqPath = new URL(req.url || "/", "http://localhost").pathname;
  const candidate = path.normalize(
    path.join(DIST_DIR, reqPath === "/" ? "index.html" : reqPath)
  );
  const safeFile = candidate.startsWith(DIST_DIR) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()
    ? candidate
    : path.join(DIST_DIR, "index.html");

  const ext = path.extname(safeFile).toLowerCase();
  res.setHeader("Content-Type", MIME_TYPES[ext] || "application/octet-stream");
  fs.createReadStream(safeFile).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const handled = await handleApiRequest(req, res);
  if (!handled) {
    serveStatic(req, res);
  }
});

server.listen(PORT, () => {
  console.log(`Catalyst API & app server listening on http://localhost:${PORT}`);
});
