import type { Category } from "@/lib/domain";

type P = { size?: number; className?: string };
const base = (size: number) => ({ width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true });

export function CatIcon({ cat, size = 26 }: P & { cat: Category }) {
  const s = base(size);
  switch (cat) {
    case "road": return <svg {...s}><path d="M9.5 3h5l4.5 16h-14z" /><path d="M7.4 12h9.2" /><path d="M8.6 7.5h6.8" /><path d="M3 21h18" /></svg>;
    case "light": return <svg {...s}><path d="M9 18h6" /><path d="M10 21.5h4" /><path d="M12 2.5a6.5 6.5 0 0 0-3.8 11.8c.5.4.8 1 .8 1.6V16h6v-.1c0-.6.3-1.2.8-1.6A6.5 6.5 0 0 0 12 2.5z" /></svg>;
    case "clean": return <svg {...s}><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M18.5 6l-1 14.5h-11L5.5 6" /><path d="M10 10.5v6" /><path d="M14 10.5v6" /></svg>;
    case "green": return <svg {...s}><path d="M12 22v-5" /><path d="M12 2.5l5.5 7.5h-3l4.5 7H5l4.5-7h-3z" /></svg>;
    case "water": return <svg {...s}><path d="M12 2.8l5.6 6.1a7.6 7.6 0 1 1-11.2 0z" /></svg>;
  }
}

export const Megaphone = ({ size = 22 }: P) => <svg {...base(size)}><path d="M3 10.5v3a1 1 0 0 0 1 1h2.5L12 19V5L6.5 9.5H4a1 1 0 0 0-1 1z" /><path d="M15.5 9a4 4 0 0 1 0 6" /><path d="M18.5 6a8 8 0 0 1 0 12" /></svg>;
export const Chevron = ({ size = 20, className }: P) => <svg {...base(size)} className={className}><path d="M9 5l7 7-7 7" /></svg>;
export const Back = ({ size = 20, className }: P) => <svg {...base(size)} className={className}><path d="M15 5l-7 7 7 7" /></svg>;
export const Search = ({ size = 18 }: P) => <svg {...base(size)}><circle cx="11" cy="11" r="7" /><path d="M20.5 20.5l-4.5-4.5" /></svg>;
export const MapIcon = ({ size = 22 }: P) => <svg {...base(size)}><path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z" /><path d="M9 4v14" /><path d="M15 6v14" /></svg>;
export const Locate = ({ size = 28 }: P) => <svg {...base(size)}><circle cx="12" cy="12" r="3.5" /><circle cx="12" cy="12" r="8" /><path d="M12 1.5v3" /><path d="M12 19.5v3" /><path d="M1.5 12h3" /><path d="M19.5 12h3" /></svg>;
export const Camera = ({ size = 26 }: P) => <svg {...base(size)}><path d="M4 7.5h3l2-3h6l2 3h3V20H4z" /><circle cx="12" cy="13.5" r="3.8" /></svg>;
export const Check = ({ size = 18 }: P) => <svg {...base(size)} strokeWidth={2.6}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
export const Shield = ({ size = 22 }: P) => <svg {...base(size)}><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></svg>;
export const Users = ({ size = 24 }: P) => <svg {...base(size)}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.9" /><path d="M16 3.1a4 4 0 0 1 0 7.8" /></svg>;
export const Copy = ({ size = 18 }: P) => <svg {...base(size)}><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h10" /></svg>;
export const Share = ({ size = 18 }: P) => <svg {...base(size)}><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7" /><path d="M12 3v12" /><path d="M7 8l5-5 5 5" /></svg>;
export const Pin = ({ size = 44 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" stroke="#fff" strokeWidth={1.2} aria-hidden>
    <path d="M12 22s7-6.3 7-12a7 7 0 0 0-14 0c0 5.7 7 12 7 12z" /><circle cx="12" cy="10" r="2.6" fill="#fff" />
  </svg>
);

export function Waves() {
  const wave = "q12 -7 24 0" + " t24 0".repeat(16);
  return (
    <svg className="waves" viewBox="0 0 390 34" preserveAspectRatio="none" aria-hidden>
      <rect width="390" height="34" fill="#1D5E9E" />
      <path d={`M0 9 ${wave}`} fill="none" stroke="#F4F1E8" strokeWidth={4} />
      <path d={`M-12 24 ${wave} t24 0`} fill="none" stroke="#F4F1E8" strokeWidth={4} />
    </svg>
  );
}
