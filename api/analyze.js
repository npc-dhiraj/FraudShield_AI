import { analyzeUrlLocally, extractUrlsFromText } from "../src/utils/urlAnalyzer.js";
import { validateAnalyzeRequest } from "./_lib/validation.js";
import { analyzeWithGemini } from "./_lib/gemini.js";

/**
 * Vercel Serverless Function: POST /api/analyze
 * Performs local URL pattern inspection and server-side Gemini scam assessment.
 */
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({
      error: "Method not allowed. Use POST /api/analyze."
    });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: "Invalid JSON request body." });
    }
  }

  const validation = validateAnalyzeRequest(body);
  if (!validation.ok) {
    return res.status(validation.status).json({ error: validation.error });
  }

  const { message, url, category } = validation.data;

  const primaryUrlAnalysis = url ? analyzeUrlLocally(url) : null;
  const embeddedUrls = message ? extractUrlsFromText(message) : [];
  const embeddedUrlAnalyses = embeddedUrls
    .filter((u) => u !== url)
    .map((u) => analyzeUrlLocally(u));

  try {
    const { assessment, model } = await analyzeWithGemini({
      message,
      url,
      category,
      primaryUrlAnalysis,
      embeddedUrlAnalyses
    });

    return res.status(200).json({
      ...assessment,
      urlAnalysis: primaryUrlAnalysis,
      embeddedUrlAnalyses,
      meta: {
        model,
        category,
        analyzedAt: new Date().toISOString(),
        heuristicNotice:
          "Risk scores are heuristic indicators, not calibrated probabilities or proof of fraud or legitimacy."
      }
    });
  } catch (err) {
    const statusCode = err?.statusCode || 500;
    return res.status(statusCode).json({
      error: err?.message || "Failed to analyze submission."
    });
  }
}
