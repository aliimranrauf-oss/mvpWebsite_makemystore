// One place that gathers every FAQ group on the site, so the homepage FAQ,
// the /pricing page and the structured data always show the same questions.
// Edit the questions themselves in lib/data.ts (developer services) and
// lib/cv-data.ts (CV & LinkedIn). Only the pricing group lives here.

import { chatbotFaqs, posFaqs, setupFaqs } from "@/lib/data";

export type FaqItem = { q: string; a: string };
export type FaqGroupData = { id: string; title: string; items: FaqItem[] };

export const pricingFaqs: FaqItem[] = [
  {
    q: "What currency are your prices in?",
    a: "Prices are in US dollars (USD). Saudi riyal (SAR) is also available at the fixed rate of 3.75 SAR per USD, for example $2,500 is SAR 9,375. If you would rather pay in another currency, tell us when you order and we confirm the equivalent before you pay.",
  },
  {
    q: "Are the prices fixed or estimates?",
    a: "Fixed. Each package and tier shows one price for what is listed. If you need extra pages, products, languages or custom features, we tell you the exact extra cost in your quote before any work starts. The Custom / Multi-Branch POS is the only one priced after a call.",
  },
  {
    q: "Which package should a shop choose?",
    a: "If you sell from a physical shop and want to be found online, take Shop Complete + POS. It includes your Google listing, website or store, chatbot, and the POS for billing and stock, and costs less than buying them separately. If you only need billing and stock, choose a POS tier on its own.",
  },
  {
    q: "Is there a monthly fee?",
    a: "Only if you want one. Setup is a one-time price. The care plan is optional, is $50 a month, and covers updates, fixes and monitoring. The POS is a one-time build with no forced monthly licence.",
  },
  {
    q: "How do I pay?",
    a: "Nothing is charged when you send a form or an enquiry. Once your scope is confirmed, we send an invoice or payment link. Payoneer is our main method, and a secure Fiverr payment is available if you prefer that route.",
  },
];

export const faqGroups: FaqGroupData[] = [
  { id: "pricing", title: "Pricing & payment", items: pricingFaqs },
  { id: "ai-chatbot", title: "AI Chatbot", items: chatbotFaqs },
  { id: "business-setup", title: "Google Business Profile, Website & Store", items: setupFaqs },
  { id: "pos-system", title: "POS & Shop Management", items: posFaqs },
];

export const allFaqItems: FaqItem[] = faqGroups.flatMap((g) => g.items);
