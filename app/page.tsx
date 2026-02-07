"use client";

import { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "skillmirror_baseline_v1";

function diff(now: number, prev: number) {
  const d = now - prev;
  return d > 0 ? `+${d}` : `${d}`;
}

function formatSec(s: number) {
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

function clamp(n: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, n));
}

function ScoreCard({
  title,
  value,
  delta,
}: {
  title: string;
  value: number;
  delta?: string | null;
}) {
  const v = clamp(value);
  const deltaColor =
    delta && delta.startsWith("+")
      ? "#16a34a"
      : delta && delta.startsWith("-")
      ? "#dc2626"
      : "#6b7280";

  return (
    <div
      style={{
        border: "1px solid #e5e7eb",
        borderRadius: 14,
        padding: 14,
        background: "white",
        boxShadow: "0 6px 18px rgba(0,0,0,0.05)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <div style={{ fontSize: 13, opacity: 0.75 }}>{title}</div>
        {delta ? (
          <div
            style={{
              fontSize: 12,
              color: deltaColor,
              fontWeight: 700,
              background: "rgba(0,0,0,0.04)",
              padding: "2px 8px",
              borderRadius: 999,
            }}
          >
            {delta}
          </div>
        ) : null}
      </div>

      <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: 8 }}>
        <div style={{ fontSize: 28, fontWeight: 800 }}>{v}</div>
        <div style={{ opacity: 0.65 }}>/100</div>
      </div>

      <div
        style={{
          marginTop: 10,
          height: 10,
          borderRadius: 999,
          background: "#f3f4f6",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${v}%`,
            height: "100%",
            background: "linear-gradient(90deg,#2563eb,#7c3aed)",
          }}
        />
      </div>
    </div>
  );
}

function MetricCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div
      style={{
        border: "1px solid #e5e7eb",
        borderRadius: 14,
        padding: 14,
        background: "white",
        boxShadow: "0 6px 18px rgba(0,0,0,0.05)",
      }}
    >
      <div style={{ fontSize: 13, opacity: 0.75 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 900, marginTop: 6 }}>{value}</div>
      {sub ? <div style={{ fontSize: 12, opacity: 0.7, marginTop: 4 }}>{sub}</div> : null}
    </div>
  );
}

function Pill({ text }: { text: string }) {
  return (
    <span
      style={{
        display: "inline-block",
        fontSize: 12,
        padding: "4px 10px",
        borderRadius: 999,
        background: "#f3f4f6",
        border: "1px solid #e5e7eb",
      }}
    >
      {text}
    </span>
  );
}

function EventBadge({ type }: { type: string }) {
  const map: Record<string, { bg: string; br: string }> = {
    TAB_SWITCHING: { bg: "#eff6ff", br: "#bfdbfe" },
    REPEATED_SEARCH: { bg: "#fefce8", br: "#fde68a" },
    ERROR_ENCOUNTERED: { bg: "#fef2f2", br: "#fecaca" },
    IDLE: { bg: "#f3f4f6", br: "#e5e7eb" },
    PROGRESS_MOMENT: { bg: "#ecfdf5", br: "#bbf7d0" },
    DISTRACTION: { bg: "#fff7ed", br: "#fed7aa" },
  };
  const c = map[type] || { bg: "#f3f4f6", br: "#e5e7eb" };

  return (
    <span
      style={{
        fontSize: 12,
        padding: "3px 8px",
        borderRadius: 999,
        background: c.bg,
        border: `1px solid ${c.br}`,
        fontWeight: 700,
      }}
    >
      {type.replaceAll("_", " ")}
    </span>
  );
}

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [baseline, setBaseline] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) setBaseline(JSON.parse(saved));
  }, []);

  const deltas = useMemo(() => {
    if (!baseline || !result) return null;
    return {
      focus: diff(result.scores.focus, baseline.scores.focus),
      efficiency: diff(result.scores.efficiency, baseline.scores.efficiency),
      learning: diff(result.scores.learning, baseline.scores.learning),
    };
  }, [baseline, result]);

  const metrics = useMemo(() => {
    if (!result?.timeline) return null;
    const tl = result.timeline as any[];
    const tabSwitches = tl.filter((t) => t.eventType === "TAB_SWITCHING").length;
    const errors = tl.filter((t) => t.eventType === "ERROR_ENCOUNTERED").length;
    const repeatedSearch = tl.filter((t) => t.eventType === "REPEATED_SEARCH").length;
    const idleEvents = tl.filter((t) => t.eventType === "IDLE").length;
    const idleApproxSec = idleEvents * 10;
    return { tabSwitches, errors, repeatedSearch, idleApproxSec };
  }, [result]);

  async function analyze() {
    if (!file) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const form = new FormData();
      form.append("video", file);

      const res = await fetch("/api/analyze", { method: "POST", body: form });
      const data = await res.json();

      if (!res.ok) setError(data?.error || "Failed");
      else setResult(data);
    } catch (e: any) {
      setError(e?.message || "Failed");
    } finally {
      setLoading(false);
    }
  }

  function downloadJSON() {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `skillmirror-report-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function downloadPDF() {
    if (!result) return;

    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(result),
    });

    if (!res.ok) {
      const err = await res.text();
      alert("PDF failed: " + err);
      return;
    }

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `skillmirror-report-${Date.now()}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(1200px 600px at 20% 10%, rgba(37,99,235,0.12), transparent 55%), radial-gradient(900px 500px at 80% 0%, rgba(124,58,237,0.12), transparent 55%), #fbfbfd",
        padding: 22,
        fontFamily: "system-ui",
      }}
    >
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <div style={{ display: "flex", gap: 14, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", marginBottom: 16 }}>
          <div>
            <div style={{ fontSize: 28, fontWeight: 900 }}>SkillMirror</div>
            <div style={{ opacity: 0.75, marginTop: 4 }}>
              Upload a 1–2 min screen recording → get scores, metrics, timeline, micro-lesson & tomorrow plan.
            </div>
            <div style={{ marginTop: 10, display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Pill text="Multimodal video reasoning" />
              <Pill text="Before/After Baseline" />
              <Pill text="Auto Micro-Lesson" />
              <Pill text="PDF + JSON Export" />
            </div>
          </div>

          <div style={{ padding: "8px 12px", borderRadius: 999, border: "1px solid #e5e7eb", background: "white", fontSize: 13, fontWeight: 700 }}>
            Baseline:{" "}
            <span style={{ color: baseline ? "#16a34a" : "#6b7280" }}>
              {baseline ? "Saved ✅" : "Not saved"}
            </span>
          </div>
        </div>

        <div style={{ border: "1px solid #e5e7eb", borderRadius: 16, padding: 16, background: "white", boxShadow: "0 8px 24px rgba(0,0,0,0.06)" }}>
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            <button
              onClick={analyze}
              disabled={!file || loading}
              style={{
                padding: "10px 14px",
                borderRadius: 12,
                border: "0",
                color: "white",
                fontWeight: 800,
                cursor: !file || loading ? "not-allowed" : "pointer",
                background: !file || loading ? "#9ca3af" : "linear-gradient(90deg,#2563eb,#7c3aed)",
              }}
            >
              {loading ? "Analyzing..." : "Analyze"}
            </button>

            {result && (
              <div style={{ marginLeft: "auto", display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  onClick={() => {
                    localStorage.setItem(STORAGE_KEY, JSON.stringify(result));
                    setBaseline(result);
                  }}
                  style={{ padding: "10px 14px", borderRadius: 12, border: "1px solid #e5e7eb", background: "white", fontWeight: 800, cursor: "pointer" }}
                >
                  Save as Baseline
                </button>

                <button
                  onClick={() => {
                    localStorage.removeItem(STORAGE_KEY);
                    setBaseline(null);
                  }}
                  disabled={!baseline}
                  style={{
                    padding: "10px 14px",
                    borderRadius: 12,
                    border: "1px solid #e5e7eb",
                    background: baseline ? "white" : "#f3f4f6",
                    fontWeight: 800,
                    cursor: baseline ? "pointer" : "not-allowed",
                    opacity: baseline ? 1 : 0.6,
                  }}
                >
                  Clear Baseline
                </button>

                <button
                  onClick={downloadJSON}
                  style={{ padding: "10px 14px", borderRadius: 12, border: "1px solid #e5e7eb", background: "white", fontWeight: 800, cursor: "pointer" }}
                >
                  Download JSON
                </button>

                <button
                  onClick={downloadPDF}
                  style={{ padding: "10px 14px", borderRadius: 12, border: "1px solid #e5e7eb", background: "white", fontWeight: 800, cursor: "pointer" }}
                >
                  Download PDF
                </button>
              </div>
            )}
          </div>

          {error && (
            <div style={{ marginTop: 12, padding: 12, borderRadius: 12, background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", fontWeight: 700, whiteSpace: "pre-wrap" }}>
              {error}
            </div>
          )}
        </div>

        {result && (
          <div style={{ marginTop: 18, display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: 16 }}>
            <div style={{ display: "grid", gap: 16 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 12 }}>
                <ScoreCard title="Focus" value={result.scores.focus} delta={deltas?.focus || null} />
                <ScoreCard title="Efficiency" value={result.scores.efficiency} delta={deltas?.efficiency || null} />
                <ScoreCard title="Learning" value={result.scores.learning} delta={deltas?.learning || null} />
              </div>

              {metrics && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: 12 }}>
                  <MetricCard label="Tab Switches" value={`${metrics.tabSwitches}`} sub="Lower is better" />
                  <MetricCard label="Errors" value={`${metrics.errors}`} sub="Errors encountered" />
                  <MetricCard label="Repeated Searches" value={`${metrics.repeatedSearch}`} sub="Same/near-same queries" />
                  <MetricCard label="Idle (approx)" value={formatSec(metrics.idleApproxSec)} sub="Approx from IDLE events" />
                </div>
              )}

              <div style={{ border: "1px solid #e5e7eb", borderRadius: 16, padding: 16, background: "white", boxShadow: "0 8px 24px rgba(0,0,0,0.06)" }}>
                <div style={{ fontSize: 14, fontWeight: 900, marginBottom: 8 }}>Session Summary</div>
                <div style={{ fontSize: 16 }}>{result.summary}</div>
              </div>

              <div style={{ border: "1px solid #e5e7eb", borderRadius: 16, padding: 16, background: "white", boxShadow: "0 8px 24px rgba(0,0,0,0.06)" }}>
                <div style={{ fontSize: 14, fontWeight: 900, marginBottom: 10 }}>Timeline</div>
                <div style={{ display: "grid", gap: 10 }}>
                  {result.timeline.slice(0, 18).map((t: any, idx: number) => (
                    <div key={idx} style={{ display: "grid", gridTemplateColumns: "90px 150px 1fr 80px", gap: 10, alignItems: "center", padding: 10, borderRadius: 12, border: "1px solid #eef2f7", background: "#fafafa" }}>
                      <div style={{ fontWeight: 900 }}>{formatSec(t.timestampSec)}</div>
                      <EventBadge type={t.eventType} />
                      <div style={{ opacity: 0.9 }}>{t.detail}</div>
                      <div style={{ textAlign: "right", fontWeight: 800, opacity: 0.8 }}>{Math.round(t.confidence * 100)}%</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div style={{ display: "grid", gap: 16 }}>
              <div style={{ border: "1px solid #e5e7eb", borderRadius: 16, padding: 16, background: "white", boxShadow: "0 8px 24px rgba(0,0,0,0.06)" }}>
                <div style={{ fontSize: 14, fontWeight: 900, marginBottom: 8 }}>Micro Lesson</div>
                <div style={{ fontSize: 16, fontWeight: 900 }}>{result.microLesson.title}</div>
                <div style={{ opacity: 0.7, marginTop: 4 }}>Duration: {result.microLesson.durationSec}s</div>
                <ul style={{ marginTop: 10 }}>
                  {result.microLesson.keyPoints.map((p: string, idx: number) => (
                    <li key={idx} style={{ marginBottom: 6 }}>{p}</li>
                  ))}
                </ul>
                <div style={{ marginTop: 12, padding: 12, borderRadius: 12, background: "#ecfdf5", border: "1px solid #bbf7d0" }}>
                  <div style={{ fontWeight: 900, marginBottom: 4 }}>Practice</div>
                  <div>{result.microLesson.practiceTask}</div>
                </div>
              </div>

              <div style={{ border: "1px solid #e5e7eb", borderRadius: 16, padding: 16, background: "white", boxShadow: "0 8px 24px rgba(0,0,0,0.06)" }}>
                <div style={{ fontSize: 14, fontWeight: 900, marginBottom: 10 }}>Top Improvements</div>
                <div style={{ display: "grid", gap: 10 }}>
                  {result.improvements.slice(0, 5).map((x: any, idx: number) => (
                    <div key={idx} style={{ border: "1px solid #eef2f7", borderRadius: 12, padding: 12, background: "#fafafa" }}>
                      <div style={{ fontWeight: 900 }}>{x.issue}</div>
                      <div style={{ opacity: 0.8, marginTop: 6 }}><b>Why:</b> {x.whyItMatters}</div>
                      <div style={{ opacity: 0.95, marginTop: 6 }}><b>Fix:</b> {x.fix}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ border: "1px solid #e5e7eb", borderRadius: 16, padding: 16, background: "white", boxShadow: "0 8px 24px rgba(0,0,0,0.06)" }}>
                <div style={{ fontSize: 14, fontWeight: 900, marginBottom: 10 }}>Tomorrow Plan</div>
                <ol style={{ margin: 0, paddingLeft: 18 }}>
                  {result.tomorrowPlan.map((t: string, idx: number) => (
                    <li key={idx} style={{ marginBottom: 8 }}>{t}</li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        )}

        <div style={{ marginTop: 18, opacity: 0.65, fontSize: 12 }}>
          Demo tip: Upload Day-1 → Save baseline → Upload Day-2 → show deltas & export PDF.
        </div>
      </div>
    </main>
  );
}
