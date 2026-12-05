export const MAX_MESSAGE_LENGTH = 4000;
export const MAX_URL_LENGTH = 2048;

export const ALLOWED_CATEGORIES = new Set([
  "general",
  "sms",
  "whatsapp",
  "email",
  "job",
  "bank",
  "payment"
]);

const VALID_LEVELS = new Set(["Low", "Medium", "High"]);

/**
 * Validates and sanitizes POST /api/analyze request payloads.
 * @param {unknown} body
 * @returns {{ ok: true, data: { message: string, url: string, category: string } } | { ok: false, status: number, error: string }}
 */
export function validateAnalyzeRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return {
      ok: false,
      status: 400,
      error: "Request body must be a JSON object."
    };
  }

  const rawMessage = body.message;
  const rawUrl = body.url;
  const rawCategory = body.category;

  if (rawMessage !== undefined && typeof rawMessage !== "string") {
    return {
      ok: false,
      status: 400,
      error: "The 'message' field must be a string."
    };
  }

  if (rawUrl !== undefined && typeof rawUrl !== "string") {
    return {
      ok: false,
      status: 400,
      error: "The 'url' field must be a string."
    };
  }

  if (rawCategory !== undefined && typeof rawCategory !== "string") {
    return {
      ok: false,
      status: 400,
      error: "The 'category' field must be a string."
    };
  }

  const message = (rawMessage || "").trim();
  const url = (rawUrl || "").trim();
  const category = (rawCategory || "general").trim().toLowerCase();

  if (!message && !url) {
    return {
      ok: false,
      status: 400,
      error: "Please provide a message, a website URL, or both to analyze."
    };
  }

  if (message.length > MAX_MESSAGE_LENGTH) {
    return {
      ok: false,
      status: 400,
      error: `Message exceeds the ${MAX_MESSAGE_LENGTH}-character limit.`
    };
  }

  if (url.length > MAX_URL_LENGTH) {
    return {
      ok: false,
      status: 400,
      error: `URL exceeds the ${MAX_URL_LENGTH}-character limit.`
    };
  }

  if (!ALLOWED_CATEGORIES.has(category)) {
    return {
      ok: false,
      status: 400,
      error: "Unsupported message category."
    };
  }

  return {
    ok: true,
    data: { message, url, category }
  };
}

/**
 * Strictly validates the structured JSON returned by Gemini.
 * Never silently converts malformed AI outputs into successful results.
 * @param {unknown} payload
 * @returns {{ ok: true, data: object } | { ok: false, error: string }}
 */
export function validateAiResponse(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { ok: false, error: "AI response must be a JSON object." };
  }

  const {
    riskLevel,
    riskScore,
    verdict,
    summary,
    indicators,
    recommendations,
    verification
  } = payload;

  if (typeof riskLevel !== "string" || !VALID_LEVELS.has(riskLevel)) {
    return { ok: false, error: "AI response has invalid 'riskLevel'." };
  }

  if (
    typeof riskScore !== "number" ||
    !Number.isFinite(riskScore) ||
    riskScore < 0 ||
    riskScore > 100
  ) {
    return { ok: false, error: "AI response has invalid 'riskScore'." };
  }

  if (typeof verdict !== "string" || !verdict.trim()) {
    return { ok: false, error: "AI response is missing a valid 'verdict'." };
  }

  if (typeof summary !== "string" || !summary.trim()) {
    return { ok: false, error: "AI response is missing a valid 'summary'." };
  }

  if (!Array.isArray(indicators)) {
    return { ok: false, error: "AI response 'indicators' must be an array." };
  }

  const cleanIndicators = [];
  for (const item of indicators) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return { ok: false, error: "AI response contains a malformed indicator." };
    }
    if (
      typeof item.title !== "string" ||
      !item.title.trim() ||
      typeof item.evidence !== "string" ||
      !item.evidence.trim() ||
      typeof item.severity !== "string" ||
      !VALID_LEVELS.has(item.severity)
    ) {
      return { ok: false, error: "AI response indicator is missing required fields." };
    }
    cleanIndicators.push({
      title: item.title.trim(),
      evidence: item.evidence.trim(),
      severity: item.severity
    });
  }

  if (!Array.isArray(recommendations) || recommendations.length === 0) {
    return { ok: false, error: "AI response 'recommendations' must be a non-empty array." };
  }

  const cleanRecommendations = [];
  for (const rec of recommendations) {
    if (typeof rec !== "string" || !rec.trim()) {
      return { ok: false, error: "AI response contains an invalid recommendation." };
    }
    cleanRecommendations.push(rec.trim());
  }

  if (typeof verification !== "string" || !verification.trim()) {
    return { ok: false, error: "AI response is missing valid 'verification' guidance." };
  }

  return {
    ok: true,
    data: {
      riskLevel,
      riskScore: Math.round(riskScore),
      verdict: verdict.trim(),
      summary: summary.trim(),
      indicators: cleanIndicators,
      recommendations: cleanRecommendations,
      verification: verification.trim()
    }
  };
}
