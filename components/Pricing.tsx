import { ArrowRight, Check } from "lucide-react";
import { Tier, services } from "@/lib/data";
import OrderButton from "@/components/OrderButton";
import { orderHref, serviceOrderHref } from "@/lib/order";
import { tierThemes, themeAt } from "@/lib/card-theme";
import PriceReveal from "./PriceReveal";
import CareerGate from "./CareerGate";

/** Full tier cards. Used on /pricing. */
export function TierGroup({
  title,
  tiers,
  cta,
  cols,
}: {
  title: string;
  tiers: Tier[];
  cta?: { href: string; label: string };
  cols?: 3 | 4;
}) {
  const themes = tierThemes(tiers);
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
        {cta && (
          <a href={cta.href} className="inline-flex items-center gap-1.5 text-sm font-medium text-mint hover:underline">
            {cta.label}
            <ArrowRight size={14} />
          </a>
        )}
      </div>
      <div className={`mt-5 grid gap-5 sm:grid-cols-2 ${cols === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
        {tiers.map((t, i) => {
          const th = themes[i];
          return (
          <PriceReveal key={t.name} index={i}>
          <div
            className={`flex h-full flex-col rounded-xl2 border p-6 shadow-sm transition-all duration-300 hover:-translate-y-2 hover:shadow-xl ${th.card} ${th.text}`}
          >
            <div className={`-mx-6 -mt-6 mb-1 rounded-t-[calc(1.25rem-1px)] px-6 py-4 ${th.head}`}>
              <p className="font-display text-lg font-semibold leading-snug">{t.name}</p>
            </div>
            <p className="mt-3 font-display text-3xl font-semibold">{t.price}</p>
            <p className={`mt-3 text-sm leading-relaxed ${th.sub}`}>{t.desc}</p>
            <ul className="mt-5 space-y-2.5 border-t border-current/10 pt-5">
              {t.features.map((f) => (
                <li key={f} className="flex items-start gap-2.5 text-sm font-medium leading-snug">
                  <span
                    className={`mt-px inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${th.tick}`}
                  >
                    <Check size={10} strokeWidth={3} aria-hidden="true" />
                  </span>
                  {f}
                </li>
              ))}
            </ul>
            <OrderButton href={orderHref(t)} plan={t.name} className={th.btn} />
          </div>
          </PriceReveal>
          );
        })}
      </div>
    </div>
  );
}

const ANCHOR: Record<string, string> = {
  "business-setup": "packages",
  "website-store": "packages",
  "ai-chatbot": "chatbot",
  "care-plan": "care",
  pos: "pos",
};

type Row = { id: string; title: string; price: string; basis: string; desc: string; page: string; quoteOnly?: boolean };

function buildRows(): Row[] {
  const rows: Row[] = services.map((s) => ({
    id: s.slug,
    title: s.title,
    price: s.price,
    basis: "Fixed quote after a short scope review",
    desc: s.desc,
    page: s.slug === "ai-chatbot" ? "/ai-chatbot" : "/business-setup",
  }));
  rows.push({
    id: "pos",
    title: "POS & Shop Management System (add-on)",
    price: "$640",
    basis: "Fixed quote after a short scope review",
    desc: "Optional inventory, billing and customer system for shops.",
    page: "/pos-system",
  });
  rows.push({
    id: "career-building",
    title: "Career Building",
    price: "Get a quote",
    basis: "Quote after a short review",
    desc: "CV writing, cover letter writing and LinkedIn optimisation, tailored to your target role.",
    page: "/cv-writing",
    quoteOnly: true,
  });
  return rows;
}

/** Compact "starting from" summary for the homepage. Full detail lives on /pricing. */
export default function Pricing() {
  const rows = buildRows();
  return (
    <section id="pricing" className="border-t border-border bg-surface/40">
      <div className="mx-auto max-w-content px-5 py-20 sm:px-8 sm:py-28">
        <div className="max-w-xl">
          <h2 className="font-display text-3xl font-semibold text-ink sm:text-4xl">Pricing</h2>
          <p className="mt-4 text-muted">
            All prices are in US dollars, with a Saudi riyal (SAR) option in the menu. Every project gets a fixed quote
            before any work starts.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((r, i) => {
            const th = themeAt(i);
            const card = (
            <PriceReveal key={r.id} index={i}>
            <div
              className={`flex h-full flex-col rounded-xl2 border p-6 shadow-sm transition-all duration-300 hover:-translate-y-2 hover:shadow-xl ${th.card} ${th.text}`}
            >
              <p className="text-sm font-semibold">{r.title}</p>
              <p className="mt-3 font-display text-3xl font-semibold">{r.price}</p>
              <span className={`mt-2 inline-flex w-fit rounded-full px-2.5 py-1 text-[11px] font-semibold ${th.chip}`}>
                {r.basis}
              </span>
              <p className={`mt-4 border-t border-current/10 pt-4 text-sm leading-relaxed ${th.sub}`}>{r.desc}</p>
              {r.quoteOnly ? (
                <OrderButton
                  href="/contact?service=career-building#order-form"
                  plan={r.title}
                  label="Get a quote"
                  className={th.btn}
                />
              ) : (
                <>
                  <OrderButton href={serviceOrderHref(r.id)} plan={r.title} className={th.btn} />
                  <a
                    href={`/pricing#${ANCHOR[r.id] ?? "packages"}`}
                    className="mt-3 text-center text-sm font-medium underline underline-offset-4"
                  >
                    See prices
                  </a>
                </>
              )}
            </div>
            </PriceReveal>
            );
            return r.quoteOnly ? <CareerGate key={r.id}>{card}</CareerGate> : card;
          })}
        </div>

        <div className="mt-10">
          <a
            href="/pricing"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-mint px-6 py-3.5 text-sm font-semibold text-white transition-transform hover:scale-[1.02]"
          >
            See full pricing
            <ArrowRight size={16} />
          </a>
        </div>
      </div>
    </section>
  );
}
