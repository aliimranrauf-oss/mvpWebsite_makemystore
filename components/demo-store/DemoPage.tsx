import { supabase } from "@/lib/supabaseClient";
import Store from "./Store";

// Reads with the public anon key, so RLS applies. Nothing here writes to the database.
export default async function DemoPage({ admin, searchParams }: { admin: boolean; searchParams: { biz?: string; lang?: string } }) {
  const fail = <div className="demo-store"><p className="wrap">No se pudo cargar la demo. / The demo could not be loaded. <a href="">Reintentar / Retry</a></p></div>;
  if (!supabase) return fail;
  const { data: businesses } = await supabase.from("demo_businesses").select("*").order("sort");
  const b = businesses?.find((x) => x.slug === searchParams.biz) ?? businesses?.[0];
  if (!b) return fail;
  const get = (table: string) => supabase!.from(table).select("*").eq("business", b.slug).order("sort");
  const [set, srv, prd, kn] = await Promise.all([
    supabase.from("demo_settings").select("*").eq("business", b.slug).single(),
    get("demo_services"), get("demo_products"), get("demo_knowledge"),
  ]);
  const s = set.data;
  if (!s || srv.error || prd.error || kn.error) return fail;
  const base = {
    info: { name: s.info_name, phone: s.info_phone, address: s.info_address },
    accent: s.accent, coupon: { code: s.coupon_code, pct: s.coupon_pct },
    on: { book: s.book_on, shop: s.shop_on, chat: s.chat_on },
    offer: { on: s.offer_on, pct: s.offer_pct, text: s.offer_text },
    open: s.open_time.slice(0, 5), close: s.close_time.slice(0, 5), gap: s.slot_gap, days: s.open_days,
    services: srv.data!.map((x) => ({ n: x.name_es, e: x.name_en, p: +x.price, d: +x.deposit })),
    products: prd.data!.map((x) => ({ n: x.name_es, e: x.name_en, p: +x.price, s: x.stock })),
    bot: { name: s.bot_name, tone: s.bot_tone, know: kn.data!.map((x) => ({ k: x.keywords, a: x.answer })) },
    log: [] as any[],
  };
  return <Store key={b.slug + admin} admin={admin} base={base} biz={b} businesses={businesses!} startEn={searchParams.lang === "en"} />;
}
