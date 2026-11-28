"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setLang } from "@/app/actions";
import { LANGS, type Lang } from "@/lib/lang";

export default function LangSwitch({ current }: { current: Lang }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div className="langs" role="group" aria-label="اللغة / Langue" aria-busy={pending}>
      {LANGS.map((l) => (
        <button key={l.code} type="button" aria-pressed={l.code === current}
          onClick={() => start(async () => { await setLang(l.code); router.refresh(); })}>
          {l.label}
        </button>
      ))}
    </div>
  );
}
