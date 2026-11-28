import type { Metadata } from "next";
import { getI18n } from "@/lib/i18n";
import { getBoundary } from "@/lib/data";
import { turnstileSiteKey } from "@/lib/turnstile";
import ReportFlow from "@/components/ReportFlow";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Signaler · بلّغ" };

export default async function ReportPage() {
  const { t, lang } = await getI18n();
  const [boundary, siteKey] = await Promise.all([getBoundary(), turnstileSiteKey()]);
  return <ReportFlow t={t} lang={lang} boundary={boundary} siteKey={siteKey} />;
}
