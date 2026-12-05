import React from "react";
import { MESSAGE_CATEGORIES, EXAMPLE_SCENARIOS } from "../data/examples.js";
import {
  MessageIcon,
  LinkIcon,
  SearchScanIcon,
  AlertIcon,
  CheckCircleIcon,
  InfoIcon,
  ArrowUpRightIcon
} from "./Icons.jsx";

export function ScannerPanel({
  category,
  onCategoryChange,
  message,
  onMessageChange,
  url,
  onUrlChange,
  localUrlPreview,
  embeddedUrlPreviews,
  onLoadExample,
  onClearAll,
  onAnalyze,
  isLoading,
  error,
  maxMessageLength,
  maxUrlLength
}) {
  const canSubmit = !isLoading && (message.trim().length > 0 || url.trim().length > 0);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (canSubmit) {
      onAnalyze();
    }
  };

  return (
    <section id="scanner" className="scanner-card card" aria-labelledby="scanner-heading">
      <div className="card-header">
        <div>
          <h2 id="scanner-heading" className="card-title">
            <MessageIcon className="title-icon" />
            Message &amp; Link Scanner
          </h2>
          <p className="card-subtitle">
            Paste a suspicious message, enter a web link, or test one of the examples below.
          </p>
        </div>

        <div className="card-header-actions">
          {(message || url) && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onClearAll}
              disabled={isLoading}
            >
              Clear Inputs
            </button>
          )}
          <span className="card-corner-arrow" aria-hidden="true">
            <ArrowUpRightIcon className="corner-arrow-icon" />
          </span>
        </div>
      </div>

      {/* Quick Test Scenarios */}
      <div className="examples-block">
        <span className="field-label">Quick test scenarios:</span>
        <div className="examples-grid">
          {EXAMPLE_SCENARIOS.map((example) => (
            <button
              key={example.id}
              type="button"
              className={`example-chip ${
                example.tag === "Legit Test"
                  ? "example-chip-legit"
                  : example.tag === "URL Test"
                    ? "example-chip-url"
                    : "example-chip-scam"
              }`}
              onClick={() => onLoadExample(example)}
              disabled={isLoading}
            >
              <span className="example-name">{example.label}</span>
              <span className="example-tag">{example.tag}</span>
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="scanner-form">
        {/* Category Selector */}
        <div className="field-group">
          <span className="field-label">Message type:</span>
          <div className="category-pills" role="radiogroup" aria-label="Message type">
            {MESSAGE_CATEGORIES.map((item) => (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={category === item.id}
                className={`pill-btn ${category === item.id ? "pill-btn-active" : ""}`}
                onClick={() => onCategoryChange(item.id)}
                disabled={isLoading}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Message Textarea */}
        <div className="field-group">
          <div className="label-row">
            <label htmlFor="message-input" className="field-label">
              Suspicious message (SMS, WhatsApp, email, job offer, bank alert)
            </label>
            <span className="char-counter">
              {message.length} / {maxMessageLength}
            </span>
          </div>
          <textarea
            id="message-input"
            className="textarea-input"
            rows={5}
            maxLength={maxMessageLength}
            placeholder="Paste the message here... Tip: Avoid pasting real passwords, PINs, or active OTPs."
            value={message}
            onChange={(e) => onMessageChange(e.target.value)}
            disabled={isLoading}
          />
        </div>

        {/* URL Scanner */}
        <div id="url-scanner" className="url-section">
          <div className="label-row">
            <label htmlFor="url-input" className="field-label">
              <LinkIcon className="inline-icon" />
              Website URL Scanner (checked locally — never visited)
            </label>
            <span className="char-counter">
              {url.length} / {maxUrlLength}
            </span>
          </div>
          <input
            id="url-input"
            type="text"
            className="text-input mono-input"
            maxLength={maxUrlLength}
            placeholder="e.g., https://example.com or http://sbi-kyc-update.xyz/login"
            value={url}
            onChange={(e) => onUrlChange(e.target.value)}
            disabled={isLoading}
            autoComplete="off"
            spellCheck="false"
          />

          {/* Instant Local URL Pattern Preview */}
          {localUrlPreview && (
            <div className="local-url-box" aria-live="polite">
              <div className="local-url-header">
                <span className="local-url-title">
                  Local URL Pattern Check:{" "}
                  <strong className="mono-text">{localUrlPreview.hostname || localUrlPreview.input}</strong>
                </span>
                <span
                  className={`mini-badge risk-pill-${localUrlPreview.localRiskLevel.toLowerCase()}`}
                >
                  {localUrlPreview.localSignalsCount === 0
                    ? "No structural red flags"
                    : `${localUrlPreview.localSignalsCount} pattern flag${
                        localUrlPreview.localSignalsCount > 1 ? "s" : ""
                      }`}
                </span>
              </div>

              {localUrlPreview.signals.length > 0 ? (
                <ul className="local-url-signals">
                  {localUrlPreview.signals.map((sig) => (
                    <li key={sig.id} className="local-signal-item">
                      <AlertIcon className={`signal-icon severity-${sig.severity.toLowerCase()}`} />
                      <div>
                        <strong>{sig.title}:</strong> <span>{sig.detail}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="local-url-clean">
                  <CheckCircleIcon className="inline-icon clean-icon" />
                  No obvious IP-host, shortener, Punycode, or deceptive subdomain patterns detected in the link text.
                </p>
              )}

              <p className="url-disclaimer">
                <InfoIcon className="inline-icon" />
                {localUrlPreview.disclaimer}
              </p>
            </div>
          )}

          {/* Embedded URLs detected inside pasted message */}
          {embeddedUrlPreviews.length > 0 && (
            <div className="embedded-urls-note">
              <span className="embedded-label">
                Links spotted inside message ({embeddedUrlPreviews.length}, analyzed locally without opening):
              </span>
              <div className="embedded-list">
                {embeddedUrlPreviews.map((item) => (
                  <div key={item.input} className="embedded-item">
                    <span className="mono-text embedded-host">{item.hostname || item.input}</span>
                    <span className={`mini-badge risk-pill-${item.localRiskLevel.toLowerCase()}`}>
                      {item.signals.length > 0
                        ? `${item.signals.length} URL flag${item.signals.length > 1 ? "s" : ""}`
                        : "Clean structure"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="error-banner" role="alert">
            <AlertIcon className="error-icon" />
            <span>{error}</span>
          </div>
        )}

        <div className="submit-row">
          <button
            type="submit"
            className="btn btn-primary btn-analyze"
            disabled={!canSubmit}
          >
            {isLoading ? (
              <>
                <span className="spinner" aria-hidden="true" />
                <span>Analyzing Scam Signals...</span>
              </>
            ) : (
              <>
                <SearchScanIcon className="btn-icon" />
                <span>Analyze for Scam Risk</span>
              </>
            )}
          </button>
          <span className="submit-hint">
            Uses server-side Gemini AI + local URL pattern checks. Links are never opened.
          </span>
        </div>
      </form>
    </section>
  );
}
