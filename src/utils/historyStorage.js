const HISTORY_STORAGE_KEY = "fraudshield_scan_history_v1";
const MAX_HISTORY_ITEMS = 15;

/**
 * Redacts long numeric sequences (e.g., OTPs, phone/account numbers) and query strings
 * so sensitive user data is not stored unnecessarily in browser localStorage.
 */
function buildSafePreview(message, url) {
  const trimmedMsg = (message || "").trim();
  if (trimmedMsg) {
    const masked = trimmedMsg
      .replace(/https?:\/\/[^\s]+/gi, "[link]")
      .replace(/\b\d{4,}\b/g, "••••")
      .replace(/\s+/g, " ")
      .trim();
    return masked.length > 78 ? `${masked.slice(0, 75)}...` : masked;
  }

  const trimmedUrl = (url || "").trim();
  if (trimmedUrl) {
    try {
      const normalized = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmedUrl)
        ? trimmedUrl
        : `https://${trimmedUrl}`;
      const parsed = new URL(normalized);
      return `URL: ${parsed.hostname}${parsed.pathname !== "/" ? "/..." : ""}`;
    } catch {
      return `URL: ${trimmedUrl.slice(0, 50)}`;
    }
  }

  return "Scan entry";
}

export function loadScanHistory() {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveScanToHistory({ message, url, category, result }) {
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    category: category || "general",
    riskLevel: result.riskLevel,
    riskScore: result.riskScore,
    verdict: result.verdict,
    preview: buildSafePreview(message, url)
  };

  const current = loadScanHistory();
  const updated = [entry, ...current].slice(0, MAX_HISTORY_ITEMS);
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota issues gracefully
  }
  return updated;
}

export function removeHistoryItem(id) {
  const updated = loadScanHistory().filter((item) => item.id !== id);
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

export function clearScanHistory() {
  try {
    window.localStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return [];
}
