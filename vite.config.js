import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

const MAX_DEV_BODY_BYTES = 32 * 1024;

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;

    req.on("data", (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_DEV_BODY_BYTES) {
        reject(Object.assign(new Error("Request payload too large."), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error("Invalid JSON request body."), { statusCode: 400 }));
      }
    });

    req.on("error", reject);
  });
}

function attachVercelResponseHelpers(res) {
  res.status = function status(code) {
    res.statusCode = code;
    return res;
  };
  res.json = function json(payload) {
    if (!res.headersSent) {
      res.setHeader("Content-Type", "application/json; charset=utf-8");
    }
    res.end(JSON.stringify(payload));
    return res;
  };
  return res;
}

function localApiMiddlewarePlugin() {
  return {
    name: "fraudshield-local-api",
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), "");
      if (env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY) {
        process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
      }
      if (env.GEMINI_MODEL && !process.env.GEMINI_MODEL) {
        process.env.GEMINI_MODEL = env.GEMINI_MODEL;
      }

      server.middlewares.use("/api/analyze", async (req, res) => {
        attachVercelResponseHelpers(res);
        try {
          if (req.method === "POST") {
            req.body = await readRequestBody(req);
          } else {
            req.body = {};
          }
          const mod = await server.ssrLoadModule("/api/analyze.js");
          await mod.default(req, res);
        } catch (err) {
          const statusCode = err?.statusCode || 500;
          if (!res.headersSent) {
            res.status(statusCode).json({
              error: err?.statusCode ? err.message : "Local API handler failed."
            });
          }
        }
      });
    }
  };
}

export default defineConfig(({ mode }) => {
  const isGhPages = mode === "ghpages";
  return {
    base: process.env.VITE_BASE_PATH || (isGhPages ? "/FraudShield_AI/" : "/"),
    plugins: [react(), localApiMiddlewarePlugin()],
    define: isGhPages
      ? {
          "import.meta.env.VITE_STATIC_MODE": JSON.stringify("true")
        }
      : undefined,
    build: {
      outDir: "dist",
      sourcemap: false
    }
  };
});
