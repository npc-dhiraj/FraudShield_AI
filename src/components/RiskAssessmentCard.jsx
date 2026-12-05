import React, { useEffect, useState } from "react";
import {
  ShieldIcon,
  AlertIcon,
  CheckCircleIcon,
  InfoIcon,
  LinkIcon,
  ChevronRightIcon
} from "./Icons.jsx";

function prefersReducedMotion() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function RiskGauge({ score, riskLevel, animationKey }) {
  const target = Math.max(0, Math.min(100, Number(score) || 0));
  const [displayScore, setDisplayScore] = useState(() => (prefersReducedMotion() ? target : 0));
  const [arcProgress, setArcProgress] = useState(() => (prefersReducedMotion() ? target : 0));

  useEffect(() => {
    if (prefersReducedMotion()) {
      setDisplayScore(target);
      setArcProgress(target);
      return;
    }

    setDisplayScore(0);
    setArcProgress(0);

    let frameId = 0;
    const rafStart = window.requestAnimationFrame(() => {
      setArcProgress(target);
      const duration = 680;
      const startTime = performance.now();

      const step = (now) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplayScore(Math.round(target * eased));
        if (progress < 1) {
          frameId = window.requestAnimationFrame(step);
        }
      };

      frameId = window.requestAnimationFrame(step);
    });

    return () => {
      window.cancelAnimationFrame(rafStart);
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, [target, animationKey]);

  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (arcProgress / 100) * circumference;
  const levelKey = (riskLevel || "Low").toLowerCase();

  return (
    <div
      className={`gauge-wrap risk-tone-${levelKey}`}
      aria-label={`Heuristic risk score ${target} out of 100`}
    >
      <div className="gauge-sphere" />
      <svg className="gauge-svg" viewBox="0 0 120 120">
        <circle className="gauge-track" cx="60" cy="60" r={radius} />
        <circle
          className="gauge-fill"
          cx="60"
          cy="60"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="gauge-center">
        <span className="gauge-score">{displayScore}</span>
        <span className="gauge-max">/ 100</span>
      </div>
    </div>
  );
}

export function RiskAssessmentCard({ result, isLoading }) {
  if (isLoading) {
    return (
      <section id="results" className="result-card dark-panel loading-card" aria-busy="true">
        <div className="scan-beam" aria-hidden="true" />
        <div className="loading-state">
          <div className="loading-ring" />
          <h3>Scanning content for social-engineering &amp; link signals...</h3>
          <p>
            Checking urgency tactics, payment pressure, impersonation cues, and URL patterns.
          </p>
        </div>
      </section>
    );
  }

  if (!result) {
    return (
      <section id="results" className="result-card dark-panel empty-result-card">
        <div className="empty-state">
          <span className="empty-icon-wrap">
            <ShieldIcon className="empty-icon" />
          </span>
          <h3>Ready to inspect suspicious content</h3>
          <p>
            Paste a message or website URL on the left and click{" "}
            <strong>Analyze for Scam Risk</strong> to view a plain-English risk score,
            detected warning signs, and step-by-step safety guidance.
          </p>
          <div className="empty-legend">
            <span className="mini-badge risk-pill-low">LOW (0–34)</span>
            <span className="mini-badge risk-pill-medium">MEDIUM (35–69)</span>
            <span className="mini-badge risk-pill-high">HIGH (70–100)</span>
          </div>
        </div>
      </section>
    );
  }

  const levelUpper = result.riskLevel.toUpperCase();
  const levelKey = result.riskLevel.toLowerCase();
  const animationKey = result?.meta?.analyzedAt || `${result.riskScore}-${result.verdict}`;

  return (
    <section
      id="results"
      key={animationKey}
      className={`result-card dark-panel result-border-${levelKey} animate-fade-in`}
      aria-live="polite"
    >
      {/* Top Score & Verdict Header */}
      <div className="result-hero">
        <RiskGauge
          score={result.riskScore}
          riskLevel={result.riskLevel}
          animationKey={animationKey}
        />

        <div className="result-headline-col">
          <div className="result-badges-row">
            <span className={`risk-badge-lg risk-pill-${levelKey}`}>
              {levelUpper} RISK
            </span>
            <span className="heuristic-tag">
              {result?.meta?.isLocalFallback
                ? "Local Heuristic Mode (Static Demo)"
                : "Heuristic Assessment — Not Probability or Proof"}
            </span>
          </div>

          <h2 className="result-verdict">{result.verdict}</h2>
          <p className="result-summary">{result.summary}</p>
        </div>
      </div>

      {/* Detected Threat Indicators */}
      <div className="result-section">
        <h3 className="section-heading">
          <AlertIcon className="inline-icon" />
          Detected Indicators ({result.indicators.length})
        </h3>

        {result.indicators.length > 0 ? (
          <div className="indicators-grid">
            {result.indicators.map((ind, idx) => (
              <div
                key={`${ind.title}-${idx}`}
                className={`indicator-item indicator-${ind.severity.toLowerCase()} stagger-row`}
                style={{ "--stagger-index": idx }}
              >
                <span className={`indicator-icon-box severity-box-${ind.severity.toLowerCase()}`}>
                  <AlertIcon className="indicator-box-svg" />
                </span>
                <div className="indicator-body">
                  <div className="indicator-top">
                    <strong className="indicator-title">{ind.title}</strong>
                    <span className={`mini-badge risk-pill-${ind.severity.toLowerCase()}`}>
                      {ind.severity}
                    </span>
                  </div>
                  <div className="indicator-evidence">
                    <span className="evidence-label">Evidence:</span>{" "}
                    <span>&ldquo;{ind.evidence}&rdquo;</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="no-indicators-box stagger-row" style={{ "--stagger-index": 0 }}>
            <span className="indicator-icon-box severity-box-low">
              <CheckCircleIcon className="indicator-box-svg" />
            </span>
            <span>
              No clear scam or pressure indicators were spotted in this text. Still, always
              verify independently before sharing sensitive info or sending money.
            </span>
          </div>
        )}
      </div>

      {/* URL Findings if present */}
      {result.urlAnalysis && result.urlAnalysis.input && (
        <div className="result-section">
          <h3 className="section-heading">
            <LinkIcon className="inline-icon" />
            URL Pattern Summary (Local Check)
          </h3>
          <div className="url-summary-box">
            <div className="url-summary-meta">
              <span className="mono-text">{result.urlAnalysis.hostname || result.urlAnalysis.input}</span>
              <span className={`mini-badge risk-pill-${result.urlAnalysis.localRiskLevel.toLowerCase()}`}>
                Local Pattern Score: {result.urlAnalysis.localScore}/100
              </span>
            </div>
            <p className="url-disclaimer-inline">
              <InfoIcon className="inline-icon" />
              {result.urlAnalysis.disclaimer}
            </p>
          </div>
        </div>
      )}

      {/* Recommended Actions */}
      <div className="result-section">
        <h3 className="section-heading">
          <CheckCircleIcon className="inline-icon" />
          Recommended Safety Actions
        </h3>
        <ul className="recommendations-list">
          {result.recommendations.map((rec, idx) => (
            <li
              key={idx}
              className="recommendation-item stagger-row"
              style={{ "--stagger-index": idx + result.indicators.length }}
            >
              <span className="rec-chevron-box" aria-hidden="true">
                <ChevronRightIcon className="rec-chevron-icon" />
              </span>
              <div className="rec-content">
                <span className="rec-index">/{String(idx + 1).padStart(2, "0")}</span>
                <span className="rec-text">{rec}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Independent Verification Box */}
      <div className="verification-box">
        <div className="verification-title">How to Verify Safely</div>
        <p>{result.verification}</p>
      </div>
    </section>
  );
}
