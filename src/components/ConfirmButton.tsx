"use client";
import { useState } from "react";
import { Users } from "./Icons";

export default function ConfirmButton({ ref_, initial, labels }: { ref_: string; initial: number; labels: { concerned: string; done: string; count: string; error: string } }) {
  const [n, setN] = useState(initial);
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  async function confirm() {
    setState("busy");
    const r = await fetch(`/api/reports/${ref_}/confirm`, { method: "POST" }).catch(() => null);
    if (!r || !r.ok) return setState("error");
    const j = (await r.json()) as { confirmations: number };
    setN(j.confirmations);
    setState("done");
  }
  const done = state === "done";
  return (
    <div className="card row" style={{ gap: 12, padding: 14 }}>
      <span style={{ width: 48, height: 48, borderRadius: "50%", background: "var(--bg)", color: "var(--action)", display: "grid", placeItems: "center", flex: "none" }}><Users /></span>
      <span style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <span className="tabular" style={{ fontSize: 24, fontWeight: 600, lineHeight: 1.2 }}>{n}</span>
        <span className="muted" style={{ fontSize: 13 }}>{labels.count}</span>
      </span>
      <button type="button" className="btn" onClick={confirm} disabled={done || state === "busy"}
        style={{ minHeight: 48, fontSize: 14, maxWidth: 170, background: done ? "var(--green-tint)" : "var(--action)", color: done ? "var(--action)" : "#fff" }}>
        {done ? labels.done : labels.concerned}
      </button>
      {state === "error" && <span className="error" role="alert">{labels.error}</span>}
    </div>
  );
}
