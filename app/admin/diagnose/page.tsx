import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { diagnose } from "@/lib/gmail";
import AdminNav from "@/components/admin/AdminNav";

export const metadata: Metadata = { title: "Diagnose - Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function DiagnosePage() {
  if (!isAdmin()) redirect("/admin/login");
  const steps = await diagnose();
  const firstFail = steps.find((s) => !s.ok);

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <AdminNav active="inbox" />
      <h1 className="font-display text-xl font-semibold text-ink">Gmail connection check</h1>
      <p className="mt-1 text-sm text-muted">Secret values are never shown here, only whether they look right.</p>

      <p className={`mt-4 rounded-lg border px-4 py-3 text-sm ${firstFail ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>
        {firstFail ? `First problem: ${firstFail.label}` : "Everything looks good. Try Inbox and Compose."}
      </p>

      <ul className="mt-4 divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface text-sm">
        {steps.map((s, i) => (
          <li key={i} className="flex gap-3 px-4 py-3">
            <span className={`mt-0.5 font-bold ${s.ok ? "text-emerald-600" : "text-red-600"}`}>{s.ok ? "✓" : "✗"}</span>
            <div className="min-w-0">
              <p className="font-medium text-ink">{s.label}</p>
              <p className="break-words text-muted">{s.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
