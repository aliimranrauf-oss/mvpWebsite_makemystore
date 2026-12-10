import { services, setupTiers, chatbotTiers, posTiers, type Tier } from "@/lib/data";

/** Every orderable plan, so a card and the contact form agree on what was picked. */
const groups = [
  { key: "setup", label: "Setup package", service: "business-setup", back: "/pricing#packages", tiers: setupTiers },
  { key: "chatbot", label: "AI Chatbot", service: "ai-chatbot", back: "/pricing#chatbot", tiers: chatbotTiers },
  { key: "pos", label: "POS system", service: "other", back: "/pricing#pos", tiers: posTiers },
];

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const plans = groups.flatMap((g) =>
  g.tiers.map((tier) => ({
    id: `${g.key}-${slugify(tier.name)}`,
    label: g.label,
    name: tier.name,
    price: tier.price,
    service: g.service,
    back: g.back,
    tier,
  }))
);

const href = (service: string, id: string) => `/contact?service=${service}&plan=${id}#order-form`;

/** Order link for a tier card. */
export function orderHref(tier: Tier) {
  const plan = plans.find((p) => p.tier === tier);
  return plan ? href(plan.service, plan.id) : "/contact#order-form";
}

/** Order link for a homepage "starting from" card. */
export function serviceOrderHref(slug: string) {
  return href(services.some((s) => s.slug === slug) ? slug : "other", `service-${slug}`);
}

export function findPlan(id?: string) {
  if (!id) return undefined;
  const plan = plans.find((p) => p.id === id);
  if (plan) return plan;
  const slug = id.replace(/^service-/, "");
  const service = services.find((s) => `service-${s.slug}` === id);
  if (service) return { label: "Service", name: service.title, price: service.price, back: "/#pricing" };
  return slug === "pos"
    ? { label: "Service", name: "POS & Shop Management System", price: "$640", back: "/#pricing" }
    : undefined;
}
