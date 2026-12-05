import React from "react";
import { ShieldIcon } from "./Icons.jsx";

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <ShieldIcon className="footer-icon" />
          <span>FraudShield AI</span>
        </div>

        <p className="footer-disclaimer">
          <strong>Privacy &amp; Accuracy Disclaimer:</strong> FraudShield AI provides heuristic
          scam risk assessments and structural URL pattern checks in plain English. AI
          assessments cannot prove whether a message or website is fraudulent or legitimate,
          and risk scores are not calibrated fraud probabilities. Untrusted URLs are never
          visited automatically. Never enter real passwords, PINs, or active OTP codes.
        </p>

        <span className="footer-tagline">Heuristic Scam &amp; Phishing Assessment</span>
      </div>
    </footer>
  );
}
