/**
 * Local deterministic URL pattern analyzer.
 * Inspects URL syntax and structural patterns only — NEVER visits or fetches URLs.
 */

const URL_SHORTENERS = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "goo.gl",
  "ow.ly",
  "is.gd",
  "buff.ly",
  "cutt.ly",
  "rb.gy",
  "shorturl.at",
  "tiny.cc",
  "rebrand.ly",
  "lnkd.in",
  "clk.im",
  "s.id",
  "v.gd",
  "bl.ink",
  "t.ly",
  "qr.ae",
  "adf.ly",
  "short.io"
]);

const HIGH_ABUSE_TLDS = new Set([
  "xyz",
  "top",
  "click",
  "loan",
  "buzz",
  "cfd",
  "gq",
  "tk",
  "ml",
  "ga",
  "cf",
  "icu",
  "vip",
  "work",
  "rest",
  "monster",
  "cam",
  "cyou",
  "sbs"
]);

const SENSITIVE_DOMAIN_KEYWORDS = [
  "kyc",
  "verify",
  "verification",
  "login",
  "signin",
  "secure",
  "security",
  "update",
  "support",
  "refund",
  "parcel",
  "customs",
  "delivery",
  "reward",
  "prize",
  "claim",
  "otp",
  "wallet",
  "urgent",
  "suspend",
  "blocked",
  "unlock"
];

const IMPERSONATED_BRAND_TOKENS = [
  "paypal",
  "amazon",
  "google",
  "microsoft",
  "apple",
  "netflix",
  "whatsapp",
  "telegram",
  "instagram",
  "facebook",
  "sbi",
  "hdfc",
  "icici",
  "axis",
  "kotak",
  "paytm",
  "phonepe",
  "gpay",
  "fedex",
  "dhl",
  "ups",
  "usps",
  "indiapost",
  "bluedart",
  "delhivery",
  "irs",
  "hmrc",
  "binance",
  "coinbase",
  "chase",
  "wellsfargo",
  "bankofamerica",
  "citibank"
];

const LOOKALIKE_PATTERNS = [
  { regex: /paypa[1l]/i, label: "Possible PayPal lookalike spelling" },
  { regex: /amaz[0o]n/i, label: "Possible Amazon lookalike spelling" },
  { regex: /micr[0o]s[0o]ft/i, label: "Possible Microsoft lookalike spelling" },
  { regex: /g[0o]{2}gle/i, label: "Possible Google lookalike spelling" },
  { regex: /app[1l]e/i, label: "Possible Apple lookalike spelling" },
  { regex: /netf[1l]ix/i, label: "Possible Netflix lookalike spelling" },
  { regex: /whatsa[p]{1,2}p|vvhatsapp/i, label: "Possible WhatsApp lookalike spelling" }
];

/**
 * Normalizes a user-supplied URL string for safe local parsing without network access.
 * @param {string} rawUrl
 * @returns {{ parsed: URL | null, normalized: string, schemeAdded: boolean, dangerousScheme: string | null }}
 */
function parseUrlSafely(rawUrl) {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) {
    return { parsed: null, normalized: "", schemeAdded: false, dangerousScheme: null };
  }

  const lower = trimmed.toLowerCase();
  if (/^(javascript|data|vbscript|file):/i.test(lower)) {
    const scheme = lower.split(":")[0];
    return { parsed: null, normalized: trimmed, schemeAdded: false, dangerousScheme: scheme };
  }

  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed);
  const candidate = hasScheme ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (!parsed.hostname) {
      return { parsed: null, normalized: trimmed, schemeAdded: !hasScheme, dangerousScheme: null };
    }
    return { parsed, normalized: parsed.href, schemeAdded: !hasScheme, dangerousScheme: null };
  } catch {
    return { parsed: null, normalized: trimmed, schemeAdded: !hasScheme, dangerousScheme: null };
  }
}

/**
 * Checks whether a hostname is an IPv4, IPv6, or numeric/hex obfuscated IP literal.
 * @param {string} hostname
 * @returns {boolean}
 */
function isIpLiteralHost(hostname) {
  const clean = hostname.replace(/^\[|\]$/g, "");
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(clean)) return true;
  if (/^0x[0-9a-f]+(\.0x[0-9a-f]+){0,3}$/i.test(clean)) return true;
  if (/^\d{7,12}$/.test(clean)) return true;
  if (clean.includes(":")) return true; // IPv6 literal
  return false;
}

/**
 * Extracts http(s) or www URLs from free-form text for passive pattern inspection.
 * @param {string} text
 * @returns {string[]}
 */
export function extractUrlsFromText(text) {
  if (!text || typeof text !== "string") return [];
  const matches = text.match(/(?:https?:\/\/|www\.)[^\s<>"')\]}]+/gi) || [];
  const cleaned = matches
    .map((item) => item.replace(/[.,;:!?]+$/, ""))
    .filter(Boolean);
  return Array.from(new Set(cleaned)).slice(0, 5);
}

/**
 * Runs deterministic pattern-based inspection on a URL without visiting it.
 * @param {string} rawUrl
 * @returns {object}
 */
export function analyzeUrlLocally(rawUrl) {
  const input = String(rawUrl || "").trim();
  if (!input) {
    return {
      isValid: false,
      input: "",
      hostname: "",
      protocol: "",
      localRiskLevel: "Low",
      localScore: 0,
      signals: [],
      disclaimer:
        "URL pattern analysis checks structural red flags only and cannot establish whether a website is safe or legitimate."
    };
  }

  const { parsed, normalized, schemeAdded, dangerousScheme } = parseUrlSafely(input);

  if (dangerousScheme) {
    return {
      isValid: true,
      input,
      normalized,
      hostname: "(non-web URI)",
      protocol: `${dangerousScheme}:`,
      localRiskLevel: "High",
      localScore: 95,
      signals: [
        {
          id: "dangerous-scheme",
          title: "Executable or non-web link scheme",
          severity: "High",
          detail: `Uses the "${dangerousScheme}:" scheme instead of a standard website address, which can execute scripts or embed hidden payloads.`
        }
      ],
      disclaimer:
        "URL pattern analysis checks structural red flags only and cannot establish whether a website is safe or legitimate."
    };
  }

  if (!parsed || !parsed.hostname.includes(".") && !isIpLiteralHost(parsed?.hostname || "")) {
    return {
      isValid: false,
      input,
      normalized: input,
      hostname: parsed?.hostname || "",
      protocol: parsed?.protocol || "",
      localRiskLevel: "Medium",
      localScore: 40,
      signals: [
        {
          id: "malformed-url",
          title: "Unusual or incomplete web address",
          severity: "Medium",
          detail: "The entered text does not follow a standard website domain format."
        }
      ],
      disclaimer:
        "URL pattern analysis checks structural red flags only and cannot establish whether a website is safe or legitimate."
    };
  }

  const signals = [];
  let score = 0;

  const hostname = parsed.hostname.toLowerCase();
  const labels = hostname.split(".").filter(Boolean);
  const tld = labels.length > 1 ? labels[labels.length - 1] : "";
  const registrableDomain = labels.length >= 2 ? `${labels[labels.length - 2]}.${tld}` : hostname;
  const subdomainPart = labels.length > 2 ? labels.slice(0, -2).join(".") : "";
  const pathAndQuery = `${parsed.pathname}${parsed.search}`.toLowerCase();

  // 1. IP-based URL
  if (isIpLiteralHost(hostname)) {
    score += 45;
    signals.push({
      id: "ip-address-host",
      title: "IP address used instead of a domain name",
      severity: "High",
      detail: `Links directly to raw IP host "${hostname}". Legitimate banks, couriers, and employers almost always use an official named domain.`
    });
  }

  // 2. Credential / @ symbol trick
  if (parsed.username || parsed.password || input.includes("@")) {
    score += 40;
    signals.push({
      id: "at-symbol-authority",
      title: "Deceptive '@' symbol in web address",
      severity: "High",
      detail:
        "Browsers ignore text before '@' and open the domain after '@'. Attackers use this to disguise the true destination."
    });
  }

  // 3. URL Shortener
  if (URL_SHORTENERS.has(hostname) || URL_SHORTENERS.has(registrableDomain)) {
    score += 30;
    signals.push({
      id: "url-shortener",
      title: "Shortened URL hides final destination",
      severity: "Medium",
      detail: `Uses shortener "${registrableDomain}". You cannot tell where this link actually goes until you expand it safely—never click unexpected short links.`
    });
  }

  // 4. Unusual characters / Punycode / Encoded host
  if (hostname.includes("xn--") || /[^\x20-\x7e]/.test(input.split("/")[2] || "")) {
    score += 35;
    signals.push({
      id: "unusual-host-chars",
      title: "Unusual characters or Punycode in domain",
      severity: "High",
      detail:
        "Contains internationalized Punycode ('xn--') or non-standard characters, which can be used in lookalike homograph attacks."
    });
  }

  if (/%[0-9a-f]{2}/i.test(hostname)) {
    score += 25;
    signals.push({
      id: "encoded-hostname",
      title: "Percent-encoded characters in domain",
      severity: "Medium",
      detail: "Domain contains encoded hex characters, often used to obscure the real host."
    });
  }

  // 5. Potentially deceptive subdomains
  if (labels.length >= 4) {
    score += 20;
    signals.push({
      id: "deep-subdomains",
      title: "Excessive subdomain nesting",
      severity: "Medium",
      detail: `Domain has ${labels.length} levels (${hostname}). Scammers often stack subdomains to push the real domain out of view on mobile screens.`
    });
  }

  if (subdomainPart) {
    const matchedSubBrand = IMPERSONATED_BRAND_TOKENS.find((brand) =>
      subdomainPart.includes(brand)
    );
    if (matchedSubBrand && !registrableDomain.includes(matchedSubBrand)) {
      score += 38;
      signals.push({
        id: "deceptive-subdomain-brand",
        title: "Brand name placed inside subdomain",
        severity: "High",
        detail: `"${matchedSubBrand}" appears in the subdomain while the actual controlling domain is "${registrableDomain}".`
      });
    }
  }

  // 6. Misleading domain structures (excessive hyphens, lookalikes, sensitive keywords)
  const hyphenCount = (hostname.match(/-/g) || []).length;
  if (hyphenCount >= 2) {
    score += 20;
    signals.push({
      id: "multi-hyphen-domain",
      title: "Multiple hyphens in domain name",
      severity: "Medium",
      detail: `Hostname contains ${hyphenCount} hyphens, a common pattern in disposable phishing domains.`
    });
  }

  for (const lookalike of LOOKALIKE_PATTERNS) {
    if (lookalike.regex.test(hostname) && !["paypal.com", "amazon.com", "microsoft.com", "google.com", "apple.com", "netflix.com", "whatsapp.com"].includes(registrableDomain)) {
      score += 35;
      signals.push({
        id: "lookalike-spelling",
        title: lookalike.label,
        severity: "High",
        detail: `Hostname "${hostname}" uses character substitution that mimics a well-known service.`
      });
      break;
    }
  }

  const matchedDomainKeywords = SENSITIVE_DOMAIN_KEYWORDS.filter((kw) =>
    hostname.includes(kw)
  );
  const matchedBrandInHost = IMPERSONATED_BRAND_TOKENS.find((brand) =>
    registrableDomain.includes(brand)
  );

  if (matchedDomainKeywords.length > 0) {
    const hasBrandAndAction = Boolean(matchedBrandInHost) || hyphenCount >= 1;
    score += hasBrandAndAction ? 28 : 15;
    signals.push({
      id: "suspicious-domain-keywords",
      title: "Action or account keywords inside domain name",
      severity: hasBrandAndAction ? "High" : "Medium",
      detail: `Domain contains "${matchedDomainKeywords.slice(0, 3).join('", "')}". Official services usually keep login or KYC pages on their main domain path rather than registering separate keyword domains.`
    });
  }

  // 7. High-abuse TLD
  if (HIGH_ABUSE_TLDS.has(tld)) {
    score += 18;
    signals.push({
      id: "high-abuse-tld",
      title: `Uncommon top-level domain (.${tld})`,
      severity: "Medium",
      detail: `The ".${tld}" extension is frequently used in low-cost disposable phishing campaigns.`
    });
  }

  // 8. Non-HTTPS (when user explicitly typed http://)
  if (!schemeAdded && parsed.protocol === "http:") {
    score += 15;
    signals.push({
      id: "insecure-http",
      title: "Unencrypted HTTP connection",
      severity: "Medium",
      detail: "Uses http:// instead of https://, meaning data sent to this address is not encrypted in transit."
    });
  }

  // 9. Non-standard port
  if (parsed.port && parsed.port !== "80" && parsed.port !== "443") {
    score += 20;
    signals.push({
      id: "unusual-port",
      title: `Non-standard network port (:${parsed.port})`,
      severity: "Medium",
      detail: `Connects to port ${parsed.port} rather than standard web ports, which is unusual for official consumer portals.`
    });
  }

  // 10. Sensitive path terms combined with other red flags
  const pathKeywords = SENSITIVE_DOMAIN_KEYWORDS.filter((kw) => pathAndQuery.includes(kw));
  if (pathKeywords.length > 0 && score >= 15) {
    score += 10;
    signals.push({
      id: "sensitive-path-terms",
      title: "Sensitive verification terms in URL path",
      severity: "Low",
      detail: `Path references "${pathKeywords.slice(0, 3).join('", "')}" alongside structural domain warnings.`
    });
  }

  const clampedScore = Math.max(0, Math.min(100, score));
  let localRiskLevel = "Low";
  if (clampedScore >= 55) {
    localRiskLevel = "High";
  } else if (clampedScore >= 25) {
    localRiskLevel = "Medium";
  }

  return {
    isValid: true,
    input,
    normalized,
    hostname,
    registrableDomain,
    protocol: parsed.protocol,
    schemeAssumed: schemeAdded,
    localRiskLevel,
    localScore: clampedScore,
    signals,
    disclaimer:
      "URL pattern analysis checks structural red flags only and cannot establish whether a website is safe or legitimate."
  };
}
