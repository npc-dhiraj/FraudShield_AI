import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ShieldIcon, LockIcon } from "./Icons.jsx";

const NAV_ITEMS = [
  { id: "scanner", href: "#scanner", label: "Scanner" },
  { id: "url-scanner", href: "#url-scanner", label: "URL Check" },
  { id: "safety-guide", href: "#safety-guide", label: "Safety Protocol" },
  { id: "history", href: "#history", label: "History" }
];

export function Navbar({ historyCount }) {
  const [activeTab, setActiveTab] = useState("scanner");
  const [indicatorStyle, setIndicatorStyle] = useState({ left: 0, width: 0, ready: false });
  const navRef = useRef(null);
  const itemRefs = useRef({});

  const updateIndicator = () => {
    const activeEl = itemRefs.current[activeTab];
    const containerEl = navRef.current;
    if (!activeEl || !containerEl) return;
    setIndicatorStyle({
      left: activeEl.offsetLeft,
      width: activeEl.offsetWidth,
      ready: true
    });
  };

  useLayoutEffect(() => {
    updateIndicator();
  }, [activeTab, historyCount]);

  useEffect(() => {
    const onResize = () => updateIndicator();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [activeTab]);

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <a href="#top" className="brand" aria-label="FraudShield AI Home">
          <span className="brand-mark">
            <ShieldIcon className="brand-icon" />
          </span>
          <span className="brand-text">
            <span className="brand-name">
              <span className="brand-dark">Fraud</span>
              <span className="brand-accent">Shield AI</span>
            </span>
            <span className="brand-sub">Scam &amp; Link Risk Intelligence</span>
          </span>
        </a>

        <nav ref={navRef} className="nav-links" aria-label="Primary navigation">
          {indicatorStyle.ready && (
            <span
              className="nav-active-pill"
              aria-hidden="true"
              style={{
                width: `${indicatorStyle.width}px`,
                transform: `translateX(${indicatorStyle.left}px)`
              }}
            />
          )}
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <a
                key={item.id}
                ref={(el) => {
                  itemRefs.current[item.id] = el;
                }}
                href={item.href}
                className={`nav-link ${isActive ? "nav-link-active" : ""}`}
                onClick={() => setActiveTab(item.id)}
              >
                <span>{item.label}</span>
                {item.id === "history" && historyCount > 0 && (
                  <span className="nav-badge">{historyCount}</span>
                )}
              </a>
            );
          })}
        </nav>

        <div className="nav-status" title="FraudShield never visits or clicks untrusted links">
          <LockIcon className="status-icon" />
          <span>Zero-Visit Link Policy</span>
        </div>
      </div>
    </header>
  );
}
