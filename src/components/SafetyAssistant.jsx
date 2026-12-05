import React from "react";
import { ShieldIcon, AlertIcon, CheckCircleIcon, ArrowUpRightIcon } from "./Icons.jsx";

const SAFETY_RULES = [
  {
    title: "Never share OTPs, PINs, or passwords",
    detail:
      "Banks, government officers, and delivery agents never need your one-time passcode or card PIN to verify or cancel a transaction."
  },
  {
    title: "Do not transfer money under pressure",
    detail:
      "Threats of account blocking, 'digital arrest', or urgent refundable job fees are classic pressure tactics. Pause and verify first."
  },
  {
    title: "Do not click suspicious or shortened links",
    detail:
      "Instead of tapping a link inside an SMS or WhatsApp message, open your browser and type the official website address yourself."
  },
  {
    title: "Verify using independently obtained numbers",
    detail:
      "Use the customer care number on the back of your bank card or the official app—never call a phone number listed inside a suspicious message."
  },
  {
    title: "Contact your bank immediately if exposed",
    detail:
      "If you shared banking details, an OTP, or paid a scammer, call your bank's fraud helpline right away to freeze your card or account."
  }
];

export function SafetyAssistant({ result }) {
  return (
    <section id="safety-guide" className="card safety-card" aria-labelledby="safety-heading">
      <div className="card-header">
        <div>
          <h2 id="safety-heading" className="card-title">
            <ShieldIcon className="title-icon" />
            Safety Protocol
          </h2>
          <p className="card-subtitle">
            Five essential safeguards to protect your accounts, identity, and family.
          </p>
        </div>
        <div className="card-header-actions">
          {result && result.riskLevel === "High" && (
            <span className="mini-badge risk-pill-high">
              <AlertIcon className="inline-icon" />
              High Caution Active
            </span>
          )}
          <span className="card-corner-arrow" aria-hidden="true">
            <ArrowUpRightIcon className="corner-arrow-icon" />
          </span>
        </div>
      </div>

      <div className="safety-grid">
        {SAFETY_RULES.map((rule, idx) => (
          <div key={idx} className="safety-rule-item">
            <div className="safety-num">/{String(idx + 1).padStart(2, "0")}</div>
            <h3>{rule.title}</h3>
            <p>{rule.detail}</p>
          </div>
        ))}
      </div>

      <div className="safety-emergency-note">
        <CheckCircleIcon className="inline-icon clean-icon" />
        <span>
          <strong>Helping someone else?</strong> Share the result summary and tell them:
          &ldquo;Never pay, install remote-access apps, or stay on a threatening video call without checking with family or your bank first.&rdquo;
        </span>
      </div>
    </section>
  );
}
