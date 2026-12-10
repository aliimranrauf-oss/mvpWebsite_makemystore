import { ArrowRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageHeader from "@/components/PageHeader";
import FaqGroup from "@/components/FaqGroup";
import { TierGroup } from "@/components/Pricing";
import {
  setupTiers,
  chatbotTiers,
  chatbotAddons,
  chatbotCarePlan,
  posTiers,
  services,
} from "@/lib/data";
import { pricingFaqs } from "@/lib/faq-groups";
import { buildMetadata, breadcrumbJsonLd, faqJsonLd } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Pricing: Google Business Profile, Websites, AI Chatbots & POS — MakeMyStore",
  description:
    "Clear USD pricing (SAR available) for Google Business Profile setup, business websites and online stores, AI chatbots, POS & shop management systems and monthly care plans. A fixed quote before work starts.",
  path: "/pricing",
  keywords: [
    "Google Business Profile setup price",
    "small business website cost",
    "AI chatbot price",
    "POS system cost",
    "shop management system price",
    "MakeMyStore pricing",
  ],
  ogLocale: "en_GB",
  imageAlt: "MakeMyStore pricing for local businesses",
});

const jumpLinks = [
  { href: "#packages", label: "Packages" },
  { href: "#chatbot", label: "AI Chatbot" },
  { href: "#pos", label: "POS System" },
  { href: "#care", label: "Care Plan" },
  { href: "#faq", label: "FAQ" },
];

function SectionHead({ title, note }: { title: string; note: string }) {
  return (
    <div className="max-w-2xl">
      <h2 className="font-display text-3xl font-semibold text-ink sm:text-4xl">{title}</h2>
      <p className="mt-3 text-muted">{note}</p>
    </div>
  );
}

export default function PricingPage() {
  const careService = services.find((x) => x.slug === "care-plan")!;
  const jsonLd = [
    faqJsonLd(pricingFaqs),
    breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Pricing", path: "/pricing" },
    ]),
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Navbar />
      <main>
        <PageHeader
          eyebrow="Pricing"
          title="Clear prices for your business"
          description="All prices are in US dollars, with a Saudi riyal (SAR) option in the menu. Pick a package, or add services one by one. Every price is fixed for what is listed, with a written quote before any work starts."
        >
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a
              href="/contact"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-mint px-6 py-3.5 text-sm font-semibold text-white transition-transform hover:scale-[1.02]"
            >
              Get a fixed quote
              <ArrowRight size={16} />
            </a>
            <a
              href="#pos"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-border bg-surface px-6 py-3.5 text-sm font-semibold text-ink transition-colors hover:border-mint/60 hover:text-mint"
            >
              See POS prices
            </a>
          </div>
        </PageHeader>

        <nav aria-label="Pricing sections" className="border-b border-border bg-surface2/60">
          <div className="mx-auto flex max-w-content flex-wrap gap-2 px-5 py-4 sm:px-8">
            {jumpLinks.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="rounded-full border border-border bg-surface px-4 py-2 text-xs font-medium text-ink transition-colors hover:border-mint/60 hover:text-mint"
              >
                {l.label}
              </a>
            ))}
          </div>
        </nav>

        <section id="packages" className="scroll-mt-24 border-b border-border">
          <div className="mx-auto max-w-content px-5 py-20 sm:px-8 sm:py-28">
            <SectionHead
              title="Setup packages"
              note="Start where you are. Each package builds on the one before it, and you can add a monthly care plan to any of them."
            />
            <div className="mt-12">
              <TierGroup
                title="Choose a package"
                tiers={setupTiers}
                cols={4}
                cta={{ href: "/business-setup", label: "Package details" }}
              />
            </div>
            <p className="mt-6 max-w-3xl text-sm text-muted">
              Starter gets you found on Google. Growth adds a full website or store. Complete adds the AI chatbot.
              Shop Complete + POS is for shops that also need billing and stock: it costs less than buying the
              website, chatbot and POS separately. Prices are fixed for what is listed. Extra pages, products or languages are quoted before work starts.
            </p>
          </div>
        </section>

        <section id="chatbot" className="scroll-mt-24 border-b border-border bg-surface/40">
          <div className="mx-auto max-w-content px-5 py-20 sm:px-8 sm:py-28">
            <SectionHead
              title="AI Chatbot"
              note="Already have a website or a Google listing? Add a chatbot on its own. One fixed price per tier, confirmed in a written quote once we know your business."
            />
            <div className="mt-12">
              <TierGroup
                title="Choose a tier"
                tiers={chatbotTiers}
                cta={{ href: "/ai-chatbot", label: "AI Chatbot details and live demo" }}
              />
            </div>
            <div className="mt-10 grid gap-8 lg:grid-cols-2">
              <div>
                <h3 className="font-display text-lg font-semibold text-ink">Optional add-ons</h3>
                <ul className="mt-4 divide-y divide-border border-y border-border">
                  {chatbotAddons.map((a) => (
                    <li key={a.name} className="flex justify-between gap-4 py-3 text-sm">
                      <span className="text-muted">{a.name}</span>
                      <span className="shrink-0 font-medium text-ink">{a.price}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-display text-lg font-semibold text-ink">{chatbotCarePlan.name}</h3>
                <p className="mt-4 text-sm font-medium text-ink">{chatbotCarePlan.price}</p>
                <p className="mt-2 text-sm leading-relaxed text-muted">{chatbotCarePlan.desc}</p>
              </div>
            </div>
          </div>
        </section>

        <section id="pos" className="scroll-mt-24 border-b border-border">
          <div className="mx-auto max-w-content px-5 py-20 sm:px-8 sm:py-28">
            <SectionHead
              title="POS & Shop Management"
              note="Inventory, billing, customers, suppliers and reports, built around your shop. A one-time build with no forced monthly licence. Need a website and chatbot too? Choose Shop Complete + POS above."
            />
            <div className="mt-12">
              <TierGroup
                title="Choose a tier"
                tiers={posTiers}
                cta={{ href: "/pos-system", label: "POS system details and live demos" }}
              />
            </div>
          </div>
        </section>

        <section id="care" className="scroll-mt-24 border-b border-border bg-surface/40">
          <div className="mx-auto max-w-content px-5 py-20 sm:px-8 sm:py-28">
            <SectionHead
              title={careService.title}
              note="Optional, and cancel any time. We keep everything running so you can focus on customers."
            />
            <div className="mt-10 grid gap-8 lg:grid-cols-2">
              <div>
                <p className="font-display text-3xl font-semibold text-ink">{careService.price}</p>
                <p className="mt-3 text-sm leading-relaxed text-muted">{careService.desc}</p>
                <ul className="mt-5 space-y-2 text-sm text-ink">
                  {careService.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5">
                      <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-mint" />
                      {pt}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-display text-lg font-semibold text-ink">Chatbot care plans</h3>
                <p className="mt-4 text-sm font-medium text-ink">{chatbotCarePlan.price}</p>
                <p className="mt-2 text-sm leading-relaxed text-muted">{chatbotCarePlan.desc}</p>
              </div>
            </div>
          </div>
        </section>

        <section id="faq" className="scroll-mt-24 border-b border-border">
          <div className="mx-auto max-w-content px-5 py-20 sm:px-8 sm:py-28">
            <div className="max-w-xl">
              <h2 className="font-display text-3xl font-semibold text-ink sm:text-4xl">Pricing questions</h2>
              <p className="mt-4 text-muted">
                More answers are in the{" "}
                <a href="/#faq" className="font-medium text-mint hover:underline">
                  full FAQ
                </a>
                .
              </p>
            </div>
            <div className="mt-10">
              <FaqGroup title="Pricing & payment" items={pricingFaqs} />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
