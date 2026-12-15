import { NextRequest, NextResponse } from "next/server";
import { buildSystemPrompt } from "@/lib/chatbot/system-prompt";
import { callGemini, DEFAULT_GEMINI_MODEL } from "@/lib/gemini";
import { isCareerBlocked } from "@/lib/geo";

export const runtime = "nodejs";

// Site-wide chat widget, powered by Gemini 3.5 Flash-Lite (same provider and
// key as the /ai-chatbot demo). Override the model with GEMINI_MODEL
// (e.g. "gemini-3.8-flash") without touching code.
const GEMINI_MODEL = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;

const MAX_HISTORY_MESSAGES = 10;
const MAX_MESSAGE_LENGTH = 1000;
// Includes Gemini thinking tokens, so keep headroom above the 2-4 sentence target.
const MAX_OUTPUT_TOKENS = 700;

const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour
// Adjust without a code change via CHAT_IP_MAX / CHAT_DAILY_MAX in Vercel.
const RATE_LIMIT_MAX_REQUESTS = Number(process.env.CHAT_IP_MAX) || 40; // per IP, per window

const GLOBAL_RATE_LIMIT_WINDOW_MS = 24 * 60 * 60 * 1000; // 1 day
const GLOBAL_RATE_LIMIT_MAX_REQUESTS = Number(process.env.CHAT_DAILY_MAX) || 400; // whole site, per day

const RESPONSE_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

const CIRCUIT_BREAKER_FAILURE_THRESHOLD = 3; // consecutive Gemini failures
const CIRCUIT_BREAKER_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes

// In-memory only, all of it: every map/counter below resets on cold start
// and isn't shared across serverless instances/regions. Fine for current
// traffic on a single Vercel deployment (same caveat as the original
// per-IP limiter) — revisit with Redis/Upstash if traffic grows enough
// that cold starts or multi-instance scaling start undercounting these.

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }

  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    return true;
  }

  entry.count += 1;
  return false;
}

// Global (site-wide, not per-IP) daily cap — a backstop against a burst
// of requests spread across many different visitors/IPs at once, which
// the per-IP limiter above can't catch on its own.
let globalRateState = { count: 0, resetAt: Date.now() + GLOBAL_RATE_LIMIT_WINDOW_MS };

function isGloballyRateLimited(): boolean {
  const now = Date.now();
  if (now > globalRateState.resetAt) {
    globalRateState = { count: 1, resetAt: now + GLOBAL_RATE_LIMIT_WINDOW_MS };
    return false;
  }
  if (globalRateState.count >= GLOBAL_RATE_LIMIT_MAX_REQUESTS) {
    return true;
  }
  globalRateState.count += 1;
  return false;
}

// Response cache for repeat questions: keyed on a normalized version of
// the latest user message, so near-identical questions from different
// visitors reuse one Gemini call instead of paying for it twice within the
// TTL window. Note this intentionally ignores prior conversation history
// as part of the cache key — if that becomes a problem (e.g. the same
// question means something different mid-conversation), key on the full
// message list instead, at the cost of a much lower cache hit rate.
const responseCache = new Map<string, { reply: string; suggestQuote: boolean; expiresAt: number }>();

function normalizeForCache(message: string): string {
  return message.toLowerCase().replace(/[^\w\s]/g, " ").replace(/\s+/g, " ").trim();
}

function getCachedResponse(message: string) {
  const key = normalizeForCache(message);
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    responseCache.delete(key);
    return null;
  }
  return entry;
}

function setCachedResponse(message: string, reply: string, suggestQuote: boolean) {
  const key = normalizeForCache(message);
  responseCache.set(key, { reply, suggestQuote, expiresAt: Date.now() + RESPONSE_CACHE_TTL_MS });
}

// Circuit breaker: if Gemini starts failing repeatedly (rate limit, outage,
// a deprecated model 404ing — all of which have happened before), stop
// hammering it on every visitor request and show a friendly message for
// a cooldown window instead. Resets to closed the moment a call succeeds.
let circuitBreakerState = { consecutiveFailures: 0, openUntil: 0 };

function isCircuitOpen(): boolean {
  return Date.now() < circuitBreakerState.openUntil;
}

function recordFailure() {
  circuitBreakerState.consecutiveFailures += 1;
  if (circuitBreakerState.consecutiveFailures >= CIRCUIT_BREAKER_FAILURE_THRESHOLD) {
    circuitBreakerState.openUntil = Date.now() + CIRCUIT_BREAKER_COOLDOWN_MS;
  }
}

function recordSuccess() {
  circuitBreakerState = { consecutiveFailures: 0, openUntil: 0 };
}

const SYSTEM_PROMPT = buildSystemPrompt();

// Visitors in Pakistan, Afghanistan, Bangladesh and the UK must not be offered Career Building.
const CAREER_BLOCKED_PROMPT =
  SYSTEM_PROMPT +
  `

--- REGION RULE (HIGHEST PRIORITY) ---
This visitor is in a region where our Career Building services are not offered.
Never mention, offer, describe or price CV writing, resumes, cover letters,
LinkedIn optimisation, career building or the portfolio website. If they ask,
say briefly that these services are not available in their region and that you
can help with Google Business Profile setup, websites and online stores, and AI
chatbots instead.`;

type IncomingMessage = { role: "user" | "assistant"; content: string };

function clean(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.error("GEMINI_API_KEY is not set");
    return NextResponse.json(
      { reply: "The AI assistant isn't configured yet — please use the contact form instead." },
      { status: 500 }
    );
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "unknown";

  if (isRateLimited(ip)) {
    return NextResponse.json(
      { reply: "You've hit the message limit for now — please try again later or use the contact form." },
      { status: 429 }
    );
  }

  if (isGloballyRateLimited()) {
    return NextResponse.json(
      { reply: "We're getting a lot of questions right now — please try again later or use the contact form." },
      { status: 429 }
    );
  }

  if (isCircuitOpen()) {
    return NextResponse.json(
      { reply: "We're experiencing high demand right now — please try again in a few minutes, or use the contact form." },
      { status: 503 }
    );
  }

  let body: { messages?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ reply: "Invalid request." }, { status: 400 });
  }

  const rawMessages = Array.isArray(body.messages) ? body.messages : [];

  const messages: IncomingMessage[] = rawMessages
    .filter(
      (m): m is IncomingMessage =>
        !!m &&
        typeof m === "object" &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string"
    )
    .map((m) => ({ role: m.role, content: clean(m.content, MAX_MESSAGE_LENGTH) }))
    .filter((m) => m.content.length > 0)
    .slice(-MAX_HISTORY_MESSAGES);

  if (messages.length === 0) {
    return NextResponse.json({ reply: "Say something and I'll do my best to help!" }, { status: 400 });
  }

  if (messages[messages.length - 1].role !== "user") {
    return NextResponse.json({ reply: "Invalid conversation state." }, { status: 400 });
  }

  const latestUserMessage = messages[messages.length - 1].content;
  const careerBlocked = isCareerBlocked(req.headers.get("x-vercel-ip-country"));
  const cached = careerBlocked ? null : getCachedResponse(latestUserMessage);
  if (cached) {
    return NextResponse.json({ reply: cached.reply, suggestQuote: cached.suggestQuote });
  }

  const result = await callGemini({
    apiKey,
    model: GEMINI_MODEL,
    system: careerBlocked ? CAREER_BLOCKED_PROMPT : SYSTEM_PROMPT,
    messages,
    maxOutputTokens: MAX_OUTPUT_TOKENS,
    thinkingLevel: "minimal",
  });

  if (!result.ok) {
    console.error("Gemini API error:", result.status, result.error);
    recordFailure();
    return NextResponse.json(
      { reply: "Something went wrong — try again, or use the contact form." },
      { status: 502 }
    );
  }

  recordSuccess();

  const rawReply = result.reply;
  const suggestQuote = rawReply.includes("[[COLLECT_CONTACT]]");
  const reply = rawReply.replace("[[COLLECT_CONTACT]]", "").trim();

  if (!careerBlocked) setCachedResponse(latestUserMessage, reply, suggestQuote);

  return NextResponse.json({ reply, suggestQuote });
}
