"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Dict } from "@/lib/dict";
import type { Lang } from "@/lib/lang";
import { CATEGORIES, CAT_STYLE, STATUS_STYLE, normalizePhone, type Category, type Status } from "@/lib/domain";
import LocationPicker, { type LatLng } from "./LocationPicker";
import { Back, Camera, CatIcon, Check, Chevron, Copy, Locate, MapIcon, Share, Shield } from "./Icons";

type Step = "what" | "where" | "similar" | "details" | "contact" | "done";
type Similar = { ref: string; title: string; description: string; status: Status; confirmations: number; distance_m: number; photo_key: string | null };
type PhotoDraft = { blob: Blob; url: string };

declare global {
  interface Window { turnstile?: { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id?: string) => void } }
}

/** Réduit et ré-encode la photo en JPEG : plus légère, et sans métadonnées EXIF (GPS compris). */
async function compress(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const max = 1600;
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/jpeg", 0.8));
}

export default function ReportFlow({ t, lang, boundary, siteKey }: { t: Dict; lang: Lang; boundary: GeoJSON.MultiPolygon | null; siteKey: string }) {
  const [step, setStep] = useState<Step>("what");
  const [cat, setCat] = useState<Category | null>(null);
  const [mode, setMode] = useState<"here" | "map" | null>(null);
  const [gps, setGps] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);
  const router = useRouter();
  const [pos, setPos] = useState<LatLng | null>(null);
  const [inside, setInside] = useState(true);
  const [landmark, setLandmark] = useState("");
  const [similar, setSimilar] = useState<Similar[]>([]);
  const [photos, setPhotos] = useState<PhotoDraft[]>([]);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [ref, setRef] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const tsBox = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => { window.scrollTo(0, 0); }, [step]);
  const go = (s: Step) => { setError(null); setStep(s); };

  function locate() {
    if (!navigator.geolocation) return setError(t.err_location);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setLocating(false); setGps({ lat: p.coords.latitude, lng: p.coords.longitude }); },
      () => { setLocating(false); setError(t.err_location); },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 },
    );
  }

  // Turnstile (anti-robots) à la dernière étape
  useEffect(() => {
    if (step !== "contact" || !tsBox.current) return;
    const render = () => { if (window.turnstile && tsBox.current && !tsBox.current.hasChildNodes()) window.turnstile.render(tsBox.current, { sitekey: siteKey, callback: setToken, "expired-callback": () => setToken(null), language: lang === "fr" ? "fr" : "ar", appearance: "interaction-only" }); };
    if (window.turnstile) return render();
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = render;
    document.head.appendChild(s);
  }, [step, siteKey, lang]);

  const stepNum = { what: 1, where: 2, similar: 2, details: 3, contact: 4, done: 4 }[step];
  const back: Partial<Record<Step, Step>> = { where: "what", similar: "where", details: "where", contact: "details" };

  async function afterWhere() {
    if (!pos || !cat) return;
    if (!inside) return setError(t.err_outside);
    if (landmark.trim().length < 2) return setError(t.err_landmark);
    const r = await fetch(`/api/similar?lat=${pos.lat}&lng=${pos.lng}&cat=${cat}`).catch(() => null);
    const items = r && r.ok ? ((await r.json()) as { items: Similar[] }).items : [];
    setSimilar(items);
    go(items.length ? "similar" : "details");
  }

  async function confirmExisting(sref: string) {
    await fetch(`/api/reports/${sref}/confirm`, { method: "POST" }).catch(() => null);
    router.push(`/r/${sref}?confirmed=1`);
  }

  async function addPhotos(files: FileList | null) {
    if (!files) return;
    const next = [...photos];
    for (const f of Array.from(files)) {
      if (next.length >= 3) break;
      try { const blob = await compress(f); next.push({ blob, url: URL.createObjectURL(blob) }); }
      catch { setError(t.err_photo); }
    }
    setPhotos(next);
  }

  async function submit() {
    if (!cat || !pos) return;
    if (!normalizePhone(phone)) return setError(t.err_phone);
    setBusy(true);
    setError(null);
    const fd = new FormData();
    fd.set("category", cat); fd.set("title", title); fd.set("description", desc); fd.set("landmark", landmark);
    fd.set("lat", String(pos.lat)); fd.set("lng", String(pos.lng));
    fd.set("name", name); fd.set("phone", phone); fd.set("consent", String(consent)); fd.set("token", token ?? "");
    photos.forEach((p, i) => fd.append("photos", p.blob, `photo-${i + 1}.jpg`));
    const r = await fetch("/api/reports", { method: "POST", body: fd }).catch(() => null);
    setBusy(false);
    if (r && r.status === 201) {
      setRef(((await r.json()) as { ref: string }).ref);
      setStep("done");
      return;
    }
    const code = r ? ((await r.json().catch(() => ({}))) as { error?: string }).error : null;
    const msg: Record<string, string> = { outside: t.err_outside, phone: t.err_phone, title: t.err_title, landmark: t.err_landmark, photo: t.err_photo, captcha: t.err_captcha };
    setError(msg[code ?? ""] ?? t.err_generic);
    if (code === "captcha") { setToken(null); window.turnstile?.reset(); }
  }

  const header = step !== "done" && (
    <div className="stack" style={{ gap: 10 }}>
      <div className="row" style={{ justifyContent: "space-between" }}>
        {back[step] ? (
          <button type="button" className="back" onClick={() => go(back[step]!)}><Back className="flip" />{t.back}</button>
        ) : (
          <Link href="/" className="back"><Back className="flip" />{t.back}</Link>
        )}
        <span className="muted" style={{ fontSize: 13, fontWeight: 600 }}>{t.step} {stepNum} {t.of} 4</span>
      </div>
      <div className="progress" aria-hidden><div style={{ width: `${stepNum * 25}%` }} /></div>
    </div>
  );

  const err = error && <p className="error" role="alert">{error}</p>;

  return (
    <>
      <main className="page page-tight" style={{ paddingBottom: step === "done" ? 40 : 24 }}>
        {header}

        {step === "what" && (
          <>
            <div><h1 style={{ fontSize: 24 }}>{t.q1}</h1><span className="muted">{t.q1hint}</span></div>
            <div className="stack">
              {CATEGORIES.map((c) => (
                <button key={c} type="button" className="choice" aria-pressed={cat === c} onClick={() => { setCat(c); go("where"); }}>
                  <span className="tile-icon" style={{ width: 52, height: 52, background: CAT_STYLE[c].tint, color: CAT_STYLE[c].color }}><CatIcon cat={c} size={30} /></span>
                  <span style={{ fontWeight: 600, fontSize: 17, flex: 1 }}>{t[`cat_${c}`]}</span>
                  <Chevron className="flip" />
                </button>
              ))}
            </div>
          </>
        )}

        {step === "where" && (
          <>
            <h1 style={{ fontSize: 24 }}>{t.q2}</h1>
            <div className="grid2">
              {([["here", t.here, t.hereSub, <Locate key="l" />], ["map", t.onMap, t.onMapSub, <MapIcon key="m" size={28} />]] as const).map(([m, label, sub, icon]) => (
                <button key={m} type="button" className="choice" aria-pressed={mode === m}
                  onClick={() => { setMode(m); setError(null); if (m === "here") locate(); }}
                  style={{ flexDirection: "column", alignItems: "flex-start", minHeight: 120, gap: 6, color: "var(--action)" }}>
                  {icon}
                  <span style={{ fontWeight: 600, color: "var(--ink)", lineHeight: 1.35 }}>{label}</span>
                  <span className="muted" style={{ fontSize: 12.5, lineHeight: 1.4 }}>{sub}</span>
                </button>
              ))}
            </div>
            {mode && (
              <>
                <LocationPicker boundary={boundary} initial={pos} target={gps} locating={locating} showSearch={mode === "map"}
                  onChange={(p, ok) => { setPos(p); setInside(ok); }}
                  labels={{ searchPh: t.searchPh, searchBtn: t.searchBtn, pinHint: t.pinHint, inZone: t.inZone, outside: t.outsideMap, locating: t.locating }} />
                <label className="field">
                  <span>{t.landmarkL}</span>
                  <input className="input" value={landmark} onChange={(e) => setLandmark(e.target.value)} placeholder={t.landmarkPh} maxLength={200} dir="auto" />
                </label>
              </>
            )}
            {err}
          </>
        )}

        {step === "similar" && (
          <>
            <div><h1 style={{ fontSize: 24 }}>{t.simTitle}</h1><span className="muted">{t.simSub}</span></div>
            {similar.map((s) => (
              <article key={s.ref} className="card stack" style={{ padding: 12 }}>
                <div className="row" style={{ alignItems: "flex-start", gap: 12 }}>
                  <span className="thumb" style={{ width: 84, height: 84, background: cat ? CAT_STYLE[cat].tint : undefined, color: cat ? CAT_STYLE[cat].color : undefined }}>
                    {s.photo_key ? <img src={`/photos/${s.photo_key}`} alt="" /> : <Camera />}
                  </span>
                  <div className="stack" style={{ gap: 4, minWidth: 0 }}>
                    <b dir="auto">{s.title}</b>
                    {s.description && <span style={{ fontSize: 13 }} dir="auto">{s.description.slice(0, 140)}</span>}
                    <span className="meta">
                      <b style={{ color: "var(--action)" }} className="tabular">{s.distance_m} {t.away}</b>
                      <span className="pill" style={{ background: STATUS_STYLE[s.status].bg, color: STATUS_STYLE[s.status].fg, fontSize: 12 }}>{t[`st_${s.status}` as keyof Dict]}</span>
                      <span>{s.confirmations} {t.confirmations}</span>
                    </span>
                  </div>
                </div>
                <div className="grid2" style={{ gap: 8 }}>
                  <button type="button" className="btn btn-primary" style={{ fontSize: 14, minHeight: 48 }} onClick={() => confirmExisting(s.ref)}>{t.same}</button>
                  <button type="button" className="btn btn-ghost" style={{ fontSize: 14, minHeight: 48 }} onClick={() => setSimilar((l) => l.filter((x) => x.ref !== s.ref))}>{t.diff}</button>
                </div>
              </article>
            ))}
            <button type="button" className="btn btn-outline" onClick={() => go("details")}>{t.simContinue}</button>
          </>
        )}

        {step === "details" && (
          <>
            <h1 style={{ fontSize: 24 }}>{t.q3}</h1>
            <div className="stack">
              <span style={{ fontWeight: 600 }}>{t.photosL}</span>
              <div className="grid3">
                {[0, 1, 2].map((i) => photos[i] ? (
                  <div key={i} className="photo-slot" style={{ borderStyle: "solid", borderColor: "var(--line)" }}>
                    <img src={photos[i].url} alt={`${t.photo} ${i + 1}`} />
                    <button type="button" className="remove" onClick={() => setPhotos((p) => p.filter((_, k) => k !== i))}>{t.remove}</button>
                  </div>
                ) : (
                  <button key={i} type="button" className="photo-slot" onClick={() => fileInput.current?.click()} disabled={i !== photos.length}
                    style={{ opacity: i === photos.length ? 1 : 0.45 }}>
                    <Camera />{t.addPhoto}
                  </button>
                ))}
              </div>
              <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={(e) => { addPhotos(e.target.files); e.target.value = ""; }} />
            </div>
            <label className="field">
              <span>{t.titleL}</span>
              <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t.titlePh} maxLength={120} dir="auto" />
            </label>
            <label className="field">
              <span>{t.descL}</span>
              <textarea className="input" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder={t.descPh} maxLength={2000} rows={4} dir="auto" />
            </label>
            {err}
          </>
        )}

        {step === "contact" && (
          <>
            <h1 style={{ fontSize: 24 }}>{t.q4}</h1>
            <div className="notice"><Shield /><span>{t.privacy}</span></div>
            <label className="field">
              <span>{t.nameL}</span>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={120} dir="auto" />
            </label>
            <label className="field">
              <span>{t.phoneL}</span>
              <span dir="ltr" className="row" style={{ gap: 0, border: "1.5px solid var(--line-strong)", borderRadius: 14, background: "#fff", overflow: "hidden", height: 50 }}>
                <span style={{ padding: "0 12px", height: "100%", display: "flex", alignItems: "center", background: "#ECE8DD", fontWeight: 600, color: "#3F4A43" }}>+212</span>
                <input type="tel" inputMode="tel" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="6 12 34 56 78"
                  style={{ flex: 1, minWidth: 0, border: 0, outline: "none", padding: "0 12px", fontSize: 16, background: "transparent" }} aria-label={t.phoneL} />
              </span>
            </label>
            <label className="card row" style={{ gap: 12, alignItems: "flex-start", padding: 14, cursor: "pointer" }}>
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} style={{ width: 22, height: 22, margin: "1px 0 0", accentColor: "var(--action)", flex: "none" }} />
              <span style={{ fontSize: 14 }}>{t.consent}</span>
            </label>
            <div ref={tsBox} />
            {err}
          </>
        )}

        {step === "done" && ref && (
          <div className="stack" style={{ alignItems: "center", textAlign: "center", gap: 18, paddingTop: 16 }}>
            <span style={{ width: 92, height: 92, borderRadius: "50%", background: "var(--action)", color: "#fff", display: "grid", placeItems: "center", boxShadow: "0 0 0 8px var(--green-tint)" }}><Check size={48} /></span>
            <h1 style={{ fontSize: 24 }}>{t.doneTitle}</h1>
            <div className="card stack" style={{ width: "100%", border: "2px dashed var(--action)", gap: 6 }}>
              <span className="muted" style={{ fontSize: 13, fontWeight: 600 }}>{t.refL}</span>
              <span className="ref" style={{ fontSize: 26, fontWeight: 600, color: "var(--action)" }}>{ref}</span>
            </div>
            <div className="grid2" style={{ width: "100%" }}>
              <button type="button" className="btn btn-ghost" onClick={async () => { await navigator.clipboard?.writeText(ref).catch(() => {}); setCopied(true); }}><Copy />{copied ? t.copied : t.copy}</button>
              <a className="btn btn-primary" style={{ fontSize: 14 }} href={`https://wa.me/?text=${encodeURIComponent(`${ref} — ${typeof window !== "undefined" ? window.location.origin : ""}/r/${ref}`)}`} target="_blank" rel="noopener"><Share />{t.share}</a>
            </div>
            <p className="muted" style={{ lineHeight: 1.6 }}>{t.keepRef}</p>
            <Link href={`/r/${ref}`} className="btn btn-primary btn-block">{t.seeFile}</Link>
          </div>
        )}
      </main>

      {(step === "where" || step === "details" || step === "contact") && (
        <div className="sticky-foot">
          {step === "where" && <button type="button" className="btn btn-primary btn-block" disabled={!mode || !pos} onClick={afterWhere}>{t.next}</button>}
          {step === "details" && <button type="button" className="btn btn-primary btn-block" onClick={() => (title.trim().length < 3 ? setError(t.err_title) : go("contact"))}>{t.next}</button>}
          {step === "contact" && <button type="button" className="btn btn-primary btn-block" disabled={!consent || busy} onClick={submit}>{busy ? t.sending : t.send}</button>}
        </div>
      )}
    </>
  );
}
