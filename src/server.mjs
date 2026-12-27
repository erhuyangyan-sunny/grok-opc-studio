/**
 * Minimal zero-dependency HTTP server serving the web workbench and JSON API.
 */

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { lintText } from "./slop-linter.mjs";
import { buildCritiqueMessages, buildRewriteMessages, buildXAngleMessages } from "./prompts.mjs";
import { callGrok, getDemoResponse } from "./grok-client.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_WEB_DIR = path.resolve(__dirname, "..", "web");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
};

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error("Request body too large."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8").trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON body."));
      }
    });
    req.on("error", reject);
  });
}

function resolveStaticFile(webDir, urlPath) {
  const cleanPath = decodeURIComponent(urlPath.split("?")[0]);
  const relative = cleanPath === "/" ? "index.html" : cleanPath.replace(/^\/+/, "");
  const resolvedRoot = path.resolve(webDir);
  const candidate = path.resolve(resolvedRoot, relative);
  if (!candidate.startsWith(resolvedRoot + path.sep) && candidate !== resolvedRoot) {
    return null;
  }
  return candidate;
}

/**
 * Create an HTTP server for grok-opc-studio.
 */
export function createAppServer({ webDir = DEFAULT_WEB_DIR, fetchImpl = globalThis.fetch } = {}) {
  return http.createServer(async (req, res) => {
    const method = req.method || "GET";
    const urlPath = (req.url || "/").split("?")[0];

    try {
      if (method === "GET" && urlPath === "/api/health") {
        sendJson(res, 200, { ok: true, service: "grok-opc-studio" });
        return;
      }

      if (method === "POST" && urlPath === "/api/lint") {
        const body = await readJsonBody(req);
        const result = lintText(body.text || "");
        sendJson(res, 200, result);
        return;
      }

      if (method === "POST" && urlPath === "/api/run") {
        const body = await readJsonBody(req);
        const mode = String(body.mode || "critique");
        const input = String(body.input || "").trim();
        const platform = String(body.platform || (mode === "x-angle" ? "x" : "blog"));
        const voiceProfile = String(body.voiceProfile || "");
        const language = body.language === "zh" ? "zh" : "en";
        const requestKey = String(body.apiKey || "").trim();
        const effectiveKey = requestKey || process.env.XAI_API_KEY || "";
        const useDemo = Boolean(body.demo) || !effectiveKey;

        if (!["critique", "rewrite", "x-angle"].includes(mode)) {
          sendJson(res, 400, { error: `Invalid mode "${mode}". Use critique, rewrite, or x-angle.` });
          return;
        }
        if (!input) {
          sendJson(res, 400, { error: "Input text is required." });
          return;
        }

        const lintResult = mode === "rewrite" ? lintText(input) : null;

        if (useDemo) {
          sendJson(res, 200, {
            ok: true,
            mode,
            demo: true,
            model: "demo-offline",
            lint: lintResult,
            output: getDemoResponse(mode, input),
          });
          return;
        }

        let messages;
        if (mode === "critique") {
          messages = buildCritiqueMessages({ topic: input, platform, voiceProfile, language });
        } else if (mode === "rewrite") {
          messages = buildRewriteMessages({
            draft: input,
            platform,
            voiceProfile,
            lintSummary: lintResult ? lintResult.summary : "",
            language,
          });
        } else {
          messages = buildXAngleMessages({
            topic: input,
            demoUrl: String(body.demoUrl || ""),
            repoUrl: String(body.repoUrl || ""),
            language,
          });
        }

        const result = await callGrok({
          messages,
          apiKey: effectiveKey,
          fetchImpl,
        });

        sendJson(res, 200, {
          ok: true,
          mode,
          demo: false,
          model: result.model,
          lint: lintResult,
          output: result.content,
          usage: result.usage,
        });
        return;
      }

      if (method === "GET" || method === "HEAD") {
        const filePath = resolveStaticFile(webDir, req.url || "/");
        if (!filePath || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
          sendJson(res, 404, { error: "Not found" });
          return;
        }
        const ext = path.extname(filePath).toLowerCase();
        const contentType = MIME_TYPES[ext] || "application/octet-stream";
        const content = fs.readFileSync(filePath);
        res.writeHead(200, {
          "Content-Type": contentType,
          "Content-Length": content.length,
        });
        if (method === "HEAD") {
          res.end();
        } else {
          res.end(content);
        }
        return;
      }

      sendJson(res, 405, { error: "Method not allowed" });
    } catch (err) {
      const msg = err?.message || "Internal server error";
      const status = /invalid json|too large|invalid mode/i.test(msg) ? 400 : 500;
      sendJson(res, status, { error: msg });
    }
  });
}
