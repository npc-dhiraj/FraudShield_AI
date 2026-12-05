import React from "react";
import { ShieldIcon, LockIcon, CheckCircleIcon } from "./Icons.jsx";

const RiskShield3D = React.lazy(() => import("./RiskShield3D.jsx"));

const RADAR_TICKS = Array.from({ length: 72 }, (_, idx) => {
  const angleDeg = idx * 5;
  const isMajor = idx % 6 === 0;
  return { angleDeg, isMajor };
});

const RADAR_ARCS = [155, 215, 275];

function DecorativeRadar() {
  return (
    <div className="hero-radar" aria-hidden="true">
      <svg className="hero-radar-svg" viewBox="0 0 640 340" fill="none">
        <g className="hero-radar-rotator">
          {RADAR_ARCS.map((r) => (
            <circle
              key={r}
              cx="320"
              cy="320"
              r={r}
              stroke="rgba(255, 255, 255, 0.14)"
              strokeWidth="1"
              strokeDasharray={r === 215 ? "3 5" : undefined}
            />
          ))}
          {RADAR_TICKS.map(({ angleDeg, isMajor }) => {
            const rad = (angleDeg * Math.PI) / 180;
            const inner = isMajor ? 286 : 292;
            const outer = 304;
            const x1 = 320 + inner * Math.cos(rad);
            const y1 = 320 + inner * Math.sin(rad);
            const x2 = 320 + outer * Math.cos(rad);
            const y2 = 320 + outer * Math.sin(rad);
            return (
              <line
                key={angleDeg}
                x1={x1.toFixed(2)}
                y1={y1.toFixed(2)}
                x2={x2.toFixed(2)}
                y2={y2.toFixed(2)}
                stroke={isMajor ? "rgba(255, 255, 255, 0.22)" : "rgba(255, 255, 255, 0.13)"}
                strokeWidth="1"
              />
            );
          })}
        </g>
        <circle
          cx="320"
          cy="320"
          r="92"
          fill="rgba(255, 255, 255, 0.025)"
          stroke="rgba(255, 255, 255, 0.14)"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}

export function Hero({ result }) {
  return (
    <section id="top" className="hero dark-panel">
      <DecorativeRadar />
      <React.Suspense fallback={null}><RiskShield3D riskScore={result?.riskScore} riskLevel={result?.riskLevel} analysisKey={result?.meta?.analyzedAt} /></React.Suspense>

      <div className="hero-inner">
        <div className="hero-eyebrow">
          <span className="eyebrow-rule" aria-hidden="true" />
          <span>SCAM PREVENTION &amp; VERIFICATION</span>
        </div>

        <h1 className="hero-title">
          Verify suspicious messages &amp; links{" "}
          <span className="hero-accent">before you click or pay.</span>
        </h1>

        <p className="hero-description">
          Paste any SMS, WhatsApp message, email, job offer, bank alert, or website address.
          FraudShield AI identifies manipulation tactics in clear English and outlines safe next steps.
        </p>

        <div className="hero-pillars">
          <div className="pillar-item">
            <ShieldIcon className="pillar-icon" />
            <span>Plain-English risk breakdown</span>
          </div>
          <span className="pillar-divider" aria-hidden="true" />
          <div className="pillar-item">
            <LockIcon className="pillar-icon" />
            <span>Untrusted URLs never opened</span>
          </div>
          <span className="pillar-divider" aria-hidden="true" />
          <div className="pillar-item">
            <CheckCircleIcon className="pillar-icon" />
            <span>Heuristic risk score (0–100)</span>
          </div>
        </div>
      </div>
    </section>
  );
}
