import { MessageSquare, Rocket, Wrench, Store, MapPin, Globe, HeartHandshake, Check } from "lucide-react";
import { themeAt } from "@/lib/card-theme";
import OrderButton from "@/components/OrderButton";
import { serviceOrderHref } from "@/lib/order";
import { services as serviceData } from "@/lib/data";

const icons = {
  "business-setup": MapPin,
  "website-store": Globe,
  "care-plan": HeartHandshake,
  "ai-chatbot": MessageSquare,
  "saas-mvp": Rocket,
  "pos-system": Store,
  "project-rescue": Wrench,
};

const services = serviceData.map((s) => ({
  ...s,
  icon: icons[s.slug as keyof typeof icons],
}));

export default function ServiceCards() {
  return (
    <section id="services" className="border-t border-border bg-surface/40">
      <div className="mx-auto max-w-content px-5 py-20 sm:px-8 sm:py-28">
        <div className="max-w-xl">
          <h2 className="font-display text-3xl font-semibold text-ink sm:text-4xl">
            Four ways to build with AI
          </h2>
          <p className="mt-4 text-muted">
            Pick the one that matches where you are — building fresh, running a
            shop, or picking up where another tool left off.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-2 xl:grid-cols-4">
          {services.map((s, i) => {
            const Icon = s.icon;
            const th = themeAt(i);
            return (
              <div
                key={s.title}
                className={`flex flex-col overflow-hidden rounded-xl2 border shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg ${th.card} ${th.text}`}
              >
                <div className={`flex items-center gap-3 px-6 py-5 sm:px-7 ${th.head}`}>
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/15 text-white">
                    <Icon size={20} />
                  </span>
                  <h3 className="font-display text-lg font-semibold leading-snug">
                    {s.title}
                  </h3>
                </div>
                <div className="flex flex-1 flex-col p-6 sm:p-7">
                <p className={`text-sm leading-relaxed ${th.sub}`}>{s.desc}</p>
                <ul className="mt-5 flex-1 space-y-2.5 border-t border-current/10 pt-5">
                  {s.points.map((p) => (
                    <li key={p} className="flex items-start gap-2.5 text-sm font-medium leading-snug">
                      <span
                        className={`mt-px inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${th.tick}`}
                      >
                        <Check size={10} strokeWidth={3} aria-hidden="true" />
                      </span>
                      {p}
                    </li>
                  ))}
                </ul>
                <div className="mt-6 flex items-center justify-between gap-3 border-t border-current/10 pt-5">
                  <span className="font-display text-lg font-semibold">{s.price}</span>
                  <a
                    href={`/${s.slug === "website-store" || s.slug === "care-plan" ? "business-setup" : s.slug}`}
                    className="inline-flex items-center gap-1.5 py-2 text-sm font-semibold underline underline-offset-4"
                  >
                    Details
                  </a>
                </div>
                <OrderButton href={serviceOrderHref(s.slug)} plan={s.title} className={th.btn} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
