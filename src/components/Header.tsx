import Link from "next/link";
import LangSwitch from "./LangSwitch";
import type { Dict } from "@/lib/dict";
import type { Lang } from "@/lib/lang";

export default function Header({ t, lang }: { t: Dict; lang: Lang }) {
  return (
    <header className="header">
      <Link href="/" className="brand">
        <img src="/crest.png" alt={t.crest} width={31} height={50} />
        <span>
          <span className="brand-name" style={{ display: "block" }}>{t.appName}</span>
          <span className="brand-sub">{t.sub}</span>
        </span>
      </Link>
      <LangSwitch current={lang} />
    </header>
  );
}
