import { analyzeUrlLocally, extractUrlsFromText } from "./urlAnalyzer.js";

const MESSAGE_RULES = [
  {
    id: "digital-arrest-coercion",
    title: "Law enforcement impersonation or coercion threat",
    severity: "High",
    weight: 45,
    pattern:
      /\b(digital\s+arrest|cyber\s*crime|narcotics|seized\s+in\s+your\s+name|rbi\s+verification\s+escrow|avoid\s+arrest|stay\s+on\s+(?:whatsapp\s+)?video\s+call|do\s+not\s+tell\s+anyone)\b/i
  },
  {
    id: "upfront-payment-demand",
    title: "Upfront fee or urgent money transfer request",
    severity: "High",
    weight: 38,
    pattern:
      /\b(pay\s+(?:a\s+)?(?:small\s+)?(?:refundable\s+)?(?:redelivery|registration|processing|verification)?\s*fee|transfer\s+(?:rs\.?|inr|usd|\$)?\s*[\d,]+|refundable\s+(?:rs\.?|inr|\$)?\s*[\d,]+\s+(?:registration|fee)|via\s+upi\s+today|escrow\s+account)\b/i,
    ignoreIf: /\bno\s+fees?\s+(?:or\s+payments?\s+)?(?:are\s+)?(?:ever\s+)?required\b/i
  },
  {
    id: "urgent-suspension-pressure",
    title: "Artificial urgency or account suspension threat",
    severity: "High",
    weight: 32,
    pattern:
      /\b(permanently\s+blocked|within\s+\d+\s*(?:hours?|mins?|minutes?)|avoid\s+suspension|kyc\s+has\s+expired|account\s+will\s+be\s+blocked|urgent:\s*dear\s+customer|or\s+it\s+will\s+be\s+returned)\b/i
  },
  {
    id: "sensitive-credential-request",
    title: "Request for OTP, PIN, PAN, or sensitive credentials",
    severity: "High",
    weight: 32,
    pattern:
      /\b(update\s+(?:your\s+)?(?:pan|kyc)|share\s+(?:your\s+)?(?:otp|pin|cvv|password)|(?:pan|aadhaar)\s*(?:&|and)\s*otp|otp\s+immediately)\b/i
  },
  {
    id: "unrealistic-job-or-prize",
    title: "No-interview job offer or prize lure",
    severity: "Medium",
    weight: 28,
    pattern:
      /\b(no\s+interview\s+(?:needed|required)|you\s+(?:have\s+)?won\s+(?:a\s+)?(?:prize|lottery)|claim\s+your\s+(?:reward|prize)|laptop\s+dispatch\s+and\s+id\s+badge)\b/i
  },
  {
    id: "generic-pressure-language",
    title: "Urgency or pressure wording",
    severity: "Medium",
    weight: 16,
    pattern: /\b(immediately|urgent(?:ly)?|act\s+now|last\s+chance|final\s+notice)\b/i,
    ignoreIf: /\bif\s+you\s+did\s+not\s+authorize\b/i
  }
];

function extractEvidenceSnippet(text, match) {
  if (!match || typeof match.index !== "number") {
    return text.slice(0, 120).trim();
  }
  const start = Math.max(0, match.index - 24);
  const end = Math.min(text.length, match.index + match[0].length + 36);
  let snippet = text.slice(start, end).trim();
  if (start > 0) snippet = `...${snippet}`;
  if (end < text.length) snippet = `${snippet}...`;
  return snippet;
}

function getRecommendations(riskLevel, hasUrl, category) {
  if (riskLevel === "High") {
    const actions = [
      "Stop immediately: do not pay money, share OTPs/PINs, or reply to this message.",
      hasUrl
        ? "Do not open or log into the link in this message. Visit the official website by typing its known address yourself."
        : "Do not use any phone numbers, UPI IDs, or payment instructions provided inside the message.",
      "If you already shared banking details or transferred money, contact your bank's official fraud helpline right away."
    ];
    if (category === "whatsapp" || category === "bank") {
      actions.push("Block and report the sender, and verify your account status only inside your official banking app.");
    }
    return actions;
  }

  if (riskLevel === "Medium") {
    return [
      "Pause before acting and treat unsolicited requests for fees, logins, or personal details with caution.",
      hasUrl
        ? "Inspect the web address carefully and prefer navigating to the service through an official bookmark or app."
        : "Confirm the sender's identity through an independent, trusted contact channel.",
      "Never share OTPs, passwords, or remote-access permissions to resolve an unexpected alert."
    ];
  }

  return [
    "No major scam patterns were flagged locally, though you should still verify unexpected requests independently.",
    hasUrl
      ? "Double-check the domain spelling before entering any credentials on a website."
      : "Use the official number on your bank card or official app if you want to confirm an account alert."
  ];
}

function getVerificationAdvice(category, hasUrl) {
  if (category === "bank" || category === "payment") {
    return "Open your official banking/UPI app directly or call the customer care number printed on the back of your debit or credit card—never rely on links or numbers inside the message.";
  }
  if (category === "job") {
    return "Check the employer's official careers website directly and confirm the interview through an official company email domain. Legitimate employers do not charge registration or laptop fees.";
  }
  if (hasUrl) {
    return "Instead of clicking the link, open a new browser tab and search for or type the organization's official domain directly to check if any alert actually exists.";
  }
  return "Contact the organization or person through a phone number or official website you found independently rather than replying to the message.";
}

/**
 * Deterministic client-side heuristic scam & URL analyzer.
 * Used when the serverless AI backend (/api/analyze) is unavailable (e.g. static GitHub Pages).
 */
export function analyzeLocally({ message = "", url = "", category = "general" }) {
  const trimmedMessage = message.trim();
  const trimmedUrl = url.trim();

  const primaryUrlAnalysis = trimmedUrl ? analyzeUrlLocally(trimmedUrl) : null;
  const embeddedUrls = trimmedMessage ? extractUrlsFromText(trimmedMessage) : [];
  const embeddedUrlAnalyses = embeddedUrls
    .filter((u) => u !== trimmedUrl)
    .map((u) => analyzeUrlLocally(u));

  const indicators = [];
  let score = 0;

  // Evaluate message rules
  if (trimmedMessage) {
    for (const rule of MESSAGE_RULES) {
      if (rule.ignoreIf && rule.ignoreIf.test(trimmedMessage)) {
        continue;
      }
      const match = rule.pattern.exec(trimmedMessage);
      if (match) {
        score += rule.weight;
        indicators.push({
          title: rule.title,
          evidence: extractEvidenceSnippet(trimmedMessage, match),
          severity: rule.severity
        });
      }
    }
  }

  // Evaluate primary and embedded URLs using local structural signals
  const allUrlAnalyses = [
    ...(primaryUrlAnalysis ? [primaryUrlAnalysis] : []),
    ...embeddedUrlAnalyses
  ];

  let maxUrlScore = 0;
  for (const urlResult of allUrlAnalyses) {
    if (!urlResult.isValid) {
      score += 18;
      indicators.push({
        title: "Malformed or unparseable web link",
        evidence: urlResult.input,
        severity: "Medium"
      });
      continue;
    }

    maxUrlScore = Math.max(maxUrlScore, urlResult.localScore);
    for (const signal of urlResult.signals) {
      indicators.push({
        title: `Link warning: ${signal.title}`,
        evidence: urlResult.hostname || urlResult.input,
        severity: signal.severity
      });
    }
  }

  // Blend URL risk score with message score so URL-only scans accurately reflect URL severity
  if (maxUrlScore > 0) {
    score = trimmedMessage
      ? Math.max(score + Math.round(maxUrlScore * 0.45), maxUrlScore)
      : maxUrlScore;
  }

  // Cap indicators cleanly and clamp score to 0..100
  const uniqueIndicators = indicators.slice(0, 6);
  const riskScore = Math.max(0, Math.min(100, Math.round(score)));

  let riskLevel = "Low";
  if (riskScore >= 70) {
    riskLevel = "High";
  } else if (riskScore >= 35) {
    riskLevel = "Medium";
  }

  let verdict = "Low Risk — No Clear Scam Patterns Found";
  let summary =
    "Local heuristic checks did not spot strong scam or phishing patterns in this submission. Running in browser-only heuristic mode (no AI backend connected).";

  if (riskLevel === "High") {
    verdict = "High Risk — Strong Scam or Phishing Indicators";
    summary =
      "This submission contains multiple classic fraud warning signs such as urgent pressure, credential or upfront fee demands, coercion, or high-risk link patterns. Assessed using local browser heuristics (static demo mode).";
  } else if (riskLevel === "Medium") {
    verdict = "Medium Risk — Verify Before Trusting";
    summary =
      "Some suspicious wording or structural link patterns were detected. Pause and verify through an official channel before clicking or paying. Assessed using local browser heuristics (static demo mode).";
  }

  const hasUrl = Boolean(trimmedUrl || embeddedUrlAnalyses.length > 0);

  return {
    riskLevel,
    riskScore,
    verdict,
    summary,
    indicators: uniqueIndicators,
    recommendations: getRecommendations(riskLevel, hasUrl, category),
    verification: getVerificationAdvice(category, hasUrl),
    urlAnalysis: primaryUrlAnalysis,
    embeddedUrlAnalyses,
    meta: {
      model: "local-heuristic",
      category,
      analyzedAt: new Date().toISOString(),
      isLocalFallback: true,
      heuristicNotice:
        "Local browser heuristic mode: risk scores are pattern indicators, not AI analysis or proof of fraud or legitimacy."
    }
  };
}
