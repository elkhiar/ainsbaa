import Link from "next/link";
import { getI18n } from "@/lib/i18n";

export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <main className="page">
      <p className="notice" style={{ background: "#F9E2DC", color: "#9A2E1C" }}>{t.err_notfound}</p>
      <Link href="/" className="btn btn-outline">{t.backHome}</Link>
    </main>
  );
}
