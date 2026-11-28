"use client";
import { useState } from "react";

export default function FlagLink({ ref_, label, thanks }: { ref_: string; label: string; thanks: string }) {
  const [done, setDone] = useState(false);
  if (done) return <p className="muted" style={{ fontSize: 13 }}>{thanks}</p>;
  return (
    <button type="button" onClick={async () => { await fetch(`/api/reports/${ref_}/flag`, { method: "POST" }).catch(() => null); setDone(true); }}
      style={{ background: "none", border: 0, color: "var(--muted)", textDecoration: "underline", fontSize: 13, minHeight: 44, padding: 0, alignSelf: "flex-start" }}>
      {label}
    </button>
  );
}
