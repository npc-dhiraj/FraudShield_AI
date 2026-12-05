import React, { useMemo, useState } from "react";
import { Navbar } from "./components/Navbar.jsx";
import { Hero } from "./components/Hero.jsx";
import { ScannerPanel } from "./components/ScannerPanel.jsx";
import { RiskAssessmentCard } from "./components/RiskAssessmentCard.jsx";
import { SafetyAssistant } from "./components/SafetyAssistant.jsx";
import { ScanHistory } from "./components/ScanHistory.jsx";
import { Footer } from "./components/Footer.jsx";
import { analyzeUrlLocally, extractUrlsFromText } from "./utils/urlAnalyzer.js";
import { analyzeLocally } from "./utils/localAnalyzer.js";
import {
  loadScanHistory,
  saveScanToHistory,
  removeHistoryItem,
  clearScanHistory
} from "./utils/historyStorage.js";

const MAX_MESSAGE_LENGTH = 4000;
const MAX_URL_LENGTH = 2048;

export default function App() {
  const [category, setCategory] = useState("general");
  const [message, setMessage] = useState("");
  const [url, setUrl] = useState("");
  const [result, setResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState(() => loadScanHistory());

  const localUrlPreview = useMemo(() => {
    const trimmed = url.trim();
    if (!trimmed) return null;
    const analysis = analyzeUrlLocally(trimmed);
    return {
      ...analysis,
      localSignalsCount: analysis.signals.length
    };
  }, [url]);

  const embeddedUrlPreviews = useMemo(() => {
    const found = extractUrlsFromText(message);
    return found
      .filter((item) => item !== url.trim())
      .map((item) => analyzeUrlLocally(item));
  }, [message, url]);

  const handleLoadExample = (example) => {
    setCategory(example.category || "general");
    setMessage(example.message || "");
    setUrl(example.url || "");
    setError("");
  };

  const handleClearAll = () => {
    setMessage("");
    setUrl("");
    setError("");
    setResult(null);
  };

  const handleAnalyze = async () => {
    const trimmedMessage = message.trim();
    const trimmedUrl = url.trim();

    if (!trimmedMessage && !trimmedUrl) {
      setError("Please paste a message, enter a website URL, or load an example.");
      return;
    }

    setError("");
    setIsLoading(true);

    const requestData = {
      message: trimmedMessage,
      url: trimmedUrl,
      category
    };

    try {
      let payload;

      if (import.meta.env.VITE_STATIC_MODE === "true") {
        payload = analyzeLocally(requestData);
      } else {
        let shouldFallbackLocally = false;

        try {
          const response = await fetch("/api/analyze", {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify(requestData)
          });

          const contentType = response.headers.get("content-type") || "";
          const isJson = contentType.includes("application/json");

          if ((response.status === 404 || response.status === 405) && !isJson) {
            shouldFallbackLocally = true;
          } else {
            let parsed;
            try {
              parsed = await response.json();
            } catch {
              if (!response.ok) {
                shouldFallbackLocally = true;
              } else {
                throw new Error("Received an unreadable response from the analysis server.");
              }
            }

            if (!shouldFallbackLocally) {
              if (!response.ok) {
                throw new Error(parsed?.error || `Analysis failed (HTTP ${response.status}).`);
              }
              payload = parsed;
            }
          }
        } catch (fetchErr) {
          if (fetchErr instanceof TypeError) {
            shouldFallbackLocally = true;
          } else {
            throw fetchErr;
          }
        }

        if (shouldFallbackLocally) {
          payload = analyzeLocally(requestData);
        }
      }

      setResult(payload);
      const updatedHistory = saveScanToHistory({
        message: trimmedMessage,
        url: trimmedUrl,
        category,
        result: payload
      });
      setHistory(updatedHistory);
    } catch (err) {
      setError(err?.message || "Unable to complete analysis. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteHistoryItem = (id) => {
    setHistory(removeHistoryItem(id));
  };

  const handleClearHistory = () => {
    setHistory(clearScanHistory());
  };

  return (
    <div className="page-backdrop">
      <div className="app-shell">
        <Navbar historyCount={history.length} />

        <main className="main-content">
          <Hero result={result} />

          <div className="dashboard-stack">
            <div className="workspace-grid">
              <ScannerPanel
                category={category}
                onCategoryChange={setCategory}
                message={message}
                onMessageChange={setMessage}
                url={url}
                onUrlChange={setUrl}
                localUrlPreview={localUrlPreview}
                embeddedUrlPreviews={embeddedUrlPreviews}
                onLoadExample={handleLoadExample}
                onClearAll={handleClearAll}
                onAnalyze={handleAnalyze}
                isLoading={isLoading}
                error={error}
                maxMessageLength={MAX_MESSAGE_LENGTH}
                maxUrlLength={MAX_URL_LENGTH}
              />

              <RiskAssessmentCard result={result} isLoading={isLoading} />
            </div>

            <SafetyAssistant result={result} />

            <ScanHistory
              items={history}
              onDeleteItem={handleDeleteHistoryItem}
              onClearAll={handleClearHistory}
            />
          </div>
        </main>

        <Footer />
      </div>
    </div>
  );
}
