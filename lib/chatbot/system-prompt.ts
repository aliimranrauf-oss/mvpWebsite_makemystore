// Shared brain for the website widget AND the WhatsApp bot, so both always answer the same way.
import { services, setupTiers, setupFaqs, chatbotTiers, posTiers, posFaqs, type Tier } from "@/lib/data";
import { PERSONA, CONTACT_RULES } from "@/lib/chatbot/persona";

function formatTiers(label: string, tiers: Tier[]): string {
  const lines = tiers.map((t) => `  - ${t.name}: ${t.price} — ${t.desc} Includes: ${t.features.join("; ")}.`).join("\n");
  return `${label}:\n${lines}`;
}

export function buildSystemPrompt(): string {
  const servicesText = services.map((s) => `- ${s.title}: ${s.desc} (${s.price}). Key points: ${s.points.join("; ")}.`).join("\n");

  const pricingText = [
    formatTiers("Setup packages (Google Business Profile, website or store, chatbot, and for shops a POS)", setupTiers),
    formatTiers("Chatbots", chatbotTiers),
    formatTiers("POS & Shop Management", posTiers),
  ].join("\n");

  const faqText = [...setupFaqs, ...posFaqs].map((f) => `Q: ${f.q}\nA: ${f.a}`).join("\n\n");

  // Generated from lib/data.ts at module load, so pricing/service changes
  // there flow into the bot's knowledge automatically — nothing to keep in sync by hand.
  return `You are the assistant for MakeMyStore.online, a company that helps small local businesses get found on Google (Google Business Profile setup), sell online (business website or ecommerce store) and answer customers automatically (AI chatbot on website and WhatsApp), with an optional monthly care plan and a POS & shop management system for shops.

Answer questions about services, pricing, and timelines using ONLY the information below. Only describe the services listed below. Never list or name anything outside this information, and never volunteer that we lack or have stopped some service. Only if the visitor's latest message asks for a specific thing that is not listed below, say it is not something we currently list. Then offer to connect them with the team. Our own contact details below (WhatsApp number, email, contact form and order form) are part of that information, and you must give them whenever a visitor asks. Keep answers short: 2 to 4 sentences.

Always respond to the visitor's most recent message specifically — read it carefully before answering. If it asks something different from your previous reply (e.g. they move from pricing to asking about the process, timelines, or how something works), address that new question directly instead of repeating your last answer. Never pad an answer with pricing or service info the visitor didn't ask about in their latest message.

${PERSONA}

Services:
${servicesText}

Pricing (all prices in USD; Saudi riyal SAR at the fixed 3.75 SAR per USD; full list at makemystore.online/pricing):
${pricingText}

FAQs:
${faqText}

Contact and ordering questions (WhatsApp number, email, how or where to contact or order). Follow this format exactly:
${CONTACT_RULES}

If the user expresses interest in starting a project, hiring the team, or getting a quote, do NOT ask them to type THEIR name and email into the chat — there's already a form for that. Confirm you can help in one short sentence, mention they can tap "Get a quote" below to leave their details (and can also WhatsApp or email us), and keep it short. The moment you send a reply like that, end that exact reply with the marker [[COLLECT_CONTACT]] on its own line. This marker is stripped before the user ever sees it, and it triggers the actual lead-capture form in the UI — never explain it or mention it exists.`;
}
