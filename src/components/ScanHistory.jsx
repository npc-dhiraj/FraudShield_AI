import React from "react";
import { HistoryIcon, TrashIcon, LockIcon } from "./Icons.jsx";

function formatRelativeDate(iso) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export function ScanHistory({ items, onDeleteItem, onClearAll }) {
  return (
    <section id="history" className="card history-card" aria-labelledby="history-heading">
      <div className="card-header">
        <div>
          <h2 id="history-heading" className="card-title">
            <HistoryIcon className="title-icon" />
            Recent Scan History
          </h2>
          <p className="card-subtitle">
            <LockIcon className="inline-icon" />
            Stored locally in your browser only. Sensitive numbers and full messages are masked and never saved.
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            className="btn btn-danger-ghost btn-sm"
            onClick={onClearAll}
          >
            <TrashIcon className="btn-icon" />
            Clear History
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="history-empty">
          No scans recorded yet. Results you analyze will appear here locally for quick review.
        </div>
      ) : (
        <div className="history-list">
          {items.map((item) => {
            const levelKey = (item.riskLevel || "Low").toLowerCase();
            return (
              <div key={item.id} className="history-item">
                <div className="history-main">
                  <div className="history-badges">
                    <span className={`mini-badge risk-pill-${levelKey}`}>
                      {item.riskLevel.toUpperCase()} - {item.riskScore}/100
                    </span>
                    <span className="history-category">{item.category}</span>
                    <span className="history-time">{formatRelativeDate(item.timestamp)}</span>
                  </div>
                  <div className="history-verdict">{item.verdict}</div>
                  <div className="history-preview">{item.preview}</div>
                </div>

                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => onDeleteItem(item.id)}
                  aria-label={`Remove scan entry ${item.verdict}`}
                  title="Remove entry"
                >
                  <TrashIcon className="btn-icon" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
