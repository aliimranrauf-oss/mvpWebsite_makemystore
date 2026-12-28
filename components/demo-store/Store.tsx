"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Admin from "./Admin";

const mins = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3);
const hm = (m: number) => String((m / 60) | 0).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };

export default function Store({ admin, base, biz, businesses, startEn }: any) {
  const KEY = "demo2-" + biz.slug;
  const [S, setS] = useState<any>(null);
  const [en, setEn] = useState<boolean>(startEn);
  const [tab, setTab] = useState("book");
  const [cart, setCart] = useState<Record<number, number>>({});
  const [code, setCode] = useState("");
  const [find, setFind] = useState("");
  const [day, setDay] = useState("");
  const [chat, setChat] = useState<[number, string][]>([]);
  const [msg, setMsg] = useState(["", ""]);
  const dlg = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch {}
    setS({ ...base, ...saved });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!S) return <div className="demo-store"><p className="wrap">Cargando… / Loading…</p></div>;

  const L = (a: string, b: string) => (en ? b : a);
  const nm = (x: any) => (en && x.e) || x.n;
  const save = (next: any) => { setS(next); try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {} };
  const up = (fn: (d: any) => void) => { const d = structuredClone(S); fn(d); save(d); };
  const reset = () => { try { localStorage.removeItem(KEY); } catch {} setS(base); };
  const pop = (t: string, p: string) => { setMsg([t, p]); dlg.current?.showModal(); };
  const url = (isAdmin: boolean, slug = biz.slug) => `/demos${isAdmin ? "/admin" : ""}?biz=${slug}${en ? "&lang=en" : ""}`;
  const days = L("Dom,Lun,Mar,Mié,Jue,Vie,Sáb", "Sun,Mon,Tue,Wed,Thu,Fri,Sat").split(",");
  const hours = `${S.days.map((d: number) => days[d]).join(", ")}, ${S.open}–${S.close}`;
  const name = S.info.name || L(biz.name_es, biz.name_en);
  const tabs = [["book", L("Reservas", "Booking")], ["shop", L("Tienda", "Shop")], ["chat", L("Asistente", "Assistant")]].filter((x) => S.on[x[0]]);
  const cur = tabs.some((x) => x[0] === tab) ? tab : tabs[0]?.[0];
  const total = S.products.reduce((t: number, p: any, i: number) => t + p.p * (cart[i] || 0), 0)
    * (S.offer.on ? 1 - S.offer.pct / 100 : 1)
    * (code && code === S.coupon.code.toUpperCase() ? 1 - Math.min(90, S.coupon.pct) / 100 : 1);

  const slots: string[] = [];
  if (day && S.days.includes(new Date(day + "T12:00").getDay())) {
    const n = new Date();
    for (let m = mins(S.open); m < mins(S.close); m += Math.max(15, S.gap))
      if (day !== today() || m > n.getHours() * 60 + n.getMinutes()) slots.push(hm(m));
  }
  const fields = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>; };

  const book = (e: FormEvent<HTMLFormElement>) => {
    const f = fields(e), s = S.services[+f.srv];
    if (!s || !f.hour) return;
    const t = `${nm(s)}, ${day} ${f.hour}`;
    up((d) => d.log.unshift({ k: "book", t: `${t}, ${f.tel}`, v: s.d }));
    pop(L("Reserva confirmada", "Booking confirmed"), t);
  };
  const order = (e: FormEvent<HTMLFormElement>) => {
    const f = fields(e);
    if (!total) return pop(L("Cesta vacía", "Empty basket"), L("Añade un producto.", "Add a product."));
    const sum = +total.toFixed(2);
    const items = S.products.map((p: any, i: number) => (cart[i] ? `${cart[i]}× ${nm(p)}` : "")).filter(Boolean).join(", ");
    const t = `${items}, ${sum} €, ${f.pay}, ${f.dir}`;
    up((d) => {
      d.products.forEach((p: any, i: number) => { if (p.s != null) p.s = Math.max(0, p.s - (cart[i] || 0)); });
      d.log.unshift({ k: "order", t, v: sum });
    });
    setCart({});
    pop(L("Pedido confirmado", "Order confirmed"), t);
  };
  const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const reply = (text: string) => {
    const q = norm(text), has = (r: RegExp) => r.test(q);
    const list = (a: any[]) => a.map((x) => `${nm(x)} (${x.p} €)`).join(", ");
    const services = S.on.book ? list(S.services) : "", products = S.on.shop ? list(S.products) : "";
    const known = S.bot.know.find((x: any) => norm(x.k).split(",").some((w) => w.trim() && q.includes(w.trim())));
    if (known) { const p = known.a.split(" / "); return p.length === 2 ? p[en ? 1 : 0] : known.a; }
    const item = [...S.services, ...S.products].find((x: any) => [x.n, x.e].some((n) => n && q.includes(norm(n))));
    if (item) return `${nm(item)}: ${item.p} €${item.s === 0 ? L(" (agotado)", " (sold out)") : ""}.`;
    if (has(/(you|u) offer|ofrec|servic|what (do|can) (you|u) (do|have)|que (hacen|haces|tienen|tienes)|menu|price|precio|cost|cuanto|cuesta|how much/))
      return [services && `${L("Servicios", "Services")}: ${services}.`, products && `${L("Productos", "Products")}: ${products}.`].filter(Boolean).join(" ");
    if (has(/discount|descuento|coupon|cupon|oferta|offer|promo|deal/))
      return [S.offer.on && L(`Ahora hay un ${S.offer.pct}% de descuento en la tienda.`, `There is ${S.offer.pct}% off in the shop right now.`), S.coupon.code && L(`Cupón ${S.coupon.code}: ${S.coupon.pct}% extra.`, `Coupon ${S.coupon.code}: ${S.coupon.pct}% extra off.`)].filter(Boolean).join(" ");
    if (has(/product|sell|buy|shop|vend|compr|tienda/) && products) return `${L("Vendemos", "We sell")}: ${products}.`;
    if (has(/hora|abr|abiert|cierr|open|close|hour|time|when/)) return `${L("Abrimos", "We are open")}: ${hours}.`;
    if (has(/cita|reserv|book|appointment/)) return S.on.book ? L("Abre la pestaña Reservas, elige servicio, día y hora, y confirma.", "Open the Booking tab, pick a service, date and time, then confirm.") : L("Las reservas están desactivadas ahora.", "Booking is turned off right now.");
    if (has(/pay|pago|pagar|bizum|card|tarjeta|cash|efectivo/)) return L("Puedes elegir Bizum, tarjeta o contra reembolso. En esta demo no se cobra nada.", "You can choose Bizum, card or cash on delivery. Nothing is charged in this demo.");
    if (has(/where|address|direccion|donde|phone|telefono|contact/)) return [S.info.address, S.info.phone].filter(Boolean).join(", ") || L("Esta demo no tiene dirección ni teléfono publicados.", "This demo has no address or phone listed.");
    if (has(/thank|gracias/)) return L("¡De nada! ¿Algo más?", "You’re welcome! Anything else?");
    if (has(/^(hi|hello|hey|hola|buenas|buenos)\b/)) return L("¡Hola! Pregúntame por servicios, precios, horario o reservas.", "Hi! Ask me about services, prices, opening hours or booking.");
    return L("No estoy seguro de eso. Puedo ayudarte con servicios, precios, productos, horario, reservas y descuentos.", "I’m not sure about that. I can help with services, prices, products, opening hours, booking and discounts.");
  };
  const ask = (q: string) => setChat((c) => [...c, [1, q], [0, reply(q)]]);
  const step = (i: number, n: number) => setCart({ ...cart, [i]: Math.min(S.products[i].s ?? 99, Math.max(0, (cart[i] || 0) + n)) });

  return (
    <div className="demo-store" lang={en ? "en" : "es"} data-admin={admin ? "1" : undefined} style={{ "--a": S.accent || biz.accent } as any}>
      <header className="bar">
        <span id="brand">{name}</span>
        <div className="group">{businesses.map((b: any) => <a key={b.slug} className={`btn ${b.slug === biz.slug ? "on" : ""}`} href={url(admin, b.slug)}>{L(b.name_es, b.name_en)}</a>)}</div>
        <div className="group">
          {!admin && <span className="btn">{L("Cesta", "Cart")} {Object.values(cart).reduce((a, b) => a + b, 0)}</span>}
          <a className="btn cta" href={url(!admin)}>{admin ? L("Volver a la tienda", "Back to the store") : L("Panel admin (demo)", "Admin panel (demo)")}</a>
          <button className="btn" onClick={() => { setEn(!en); history.replaceState(null, "", `?biz=${biz.slug}${en ? "" : "&lang=en"}`); }}>{en ? "Español" : "English"}</button>
        </div>
      </header>
      <div className="wrap">
        {admin ? <Admin S={S} up={up} save={save} reset={reset} base={base} biz={biz} L={L} nm={nm} days={days} pop={pop} /> : <>
          <header className="hero">
            <div><h1>{L("Tu negocio vende incluso cuando cierras", "Your business sells even when you’re closed")}</h1><p>{L("Demostración: no se cobra ni se envía nada.", "Demo: nothing is charged or sent.")}</p>
              <div className="actions">
                <a className="btn solid" href="#tienda">{L("Probar la demo", "Try the demo")}</a>
                <a className="btn ghost" href={url(true)}>{L("Ver mis pedidos en el panel", "See my orders in the panel")}</a>
              </div></div>
            <div className="stage">
              <div className="note"><strong>{L("Nueva reserva", "New booking")}</strong></div>
              <div className="note"><strong>{L("Señal recibida: 20 €", "Deposit received: €20")}</strong><p>Bizum (demo)</p></div>
              <div className="note"><strong>{L("Recordatorio programado", "Reminder scheduled")}</strong></div>
            </div>
          </header>
          {S.offer.on && <div className="offer">{S.offer.text || L(`Oferta: ${S.offer.pct}% de descuento en la tienda`, `Offer: ${S.offer.pct}% off in the shop`)}</div>}
          <nav id="tienda">{tabs.map((x) => <button key={x[0]} aria-pressed={x[0] === cur} onClick={() => setTab(x[0])}>{x[1]}</button>)}</nav>
          {cur && <main className="panel">
            {cur === "book" && <>
              <h2>{L("Reserva tu cita", "Book your appointment")}</h2><p>{hours}</p>
              <form onSubmit={book}>
                <label>{L("Servicio", "Service")}<select name="srv">{S.services.map((s: any, i: number) => <option key={i} value={i}>{`${nm(s)}, ${s.p} € (${L("señal", "deposit")} ${s.d} €)`}</option>)}</select></label>
                <label>{L("Día", "Date")}<input type="date" min={today()} value={day} onChange={(e) => setDay(e.target.value)} required /></label>
                <label>{L("Hora", "Time")}<select name="hour" required>{day && !slots.length && <option value="">{L("Sin horas ese día", "No times that day")}</option>}{slots.map((x) => <option key={x}>{x}</option>)}</select></label>
                <label>{L("Móvil (usa uno falso)", "Mobile (use a fake one)")}<input name="tel" type="tel" required /></label>
                <button className="go">{L("Pagar señal con Bizum (simulado)", "Pay deposit with Bizum (simulated)")}</button>
              </form>
            </>}
            {cur === "shop" && <>
              <h2>{L("Tienda", "Shop")}</h2>
              <input placeholder={L("Buscar productos", "Search products")} value={find} onChange={(e) => setFind(e.target.value)} />
              <div className="goods">{S.products.map((p: any, i: number) => nm(p).toLowerCase().includes(find.toLowerCase()) && (
                <div className="good" key={i}><div className="art">{nm(p).slice(0, 1)}</div><strong>{nm(p)}</strong>
                  <div className="line"><span className="num">{p.p} €</span>{p.s === 0 ? <em>{L("Agotado", "Sold out")}</em> : <span><button className="step" onClick={() => step(i, -1)}>−</button> {cart[i] || 0} <button className="step" onClick={() => step(i, 1)}>+</button></span>}</div>
                </div>))}</div>
              <form onSubmit={order}>
                <label>{L("Cupón", "Coupon")}<input value={code} onChange={(e) => setCode(e.target.value.trim().toUpperCase())} /></label>
                <div className="line"><span>Total</span><span className="num">{total.toFixed(2)} €</span></div>
                <label>{L("Dirección (usa una falsa)", "Address (use a fake one)")}<input name="dir" required /></label>
                <label>{L("Forma de pago (simulada)", "Payment (simulated)")}<select name="pay">{["Bizum", L("Tarjeta", "Card"), L("Contra reembolso", "Cash on delivery")].map((x) => <option key={x}>{x}</option>)}</select></label>
                <button className="go">{L("Confirmar pedido (demo)", "Confirm order (demo)")}</button>
              </form>
            </>}
            {cur === "chat" && <>
              <h2>{S.bot.name}</h2>
              <div id="log" ref={(el) => { if (el) el.scrollTop = el.scrollHeight; }}>{[[0, L("¡Hola! ¿En qué puedo ayudarte?", "Hi! How can I help?")] as [number, string], ...chat].map((m, i) => <div key={i} className={`msg ${m[0] ? "me" : ""}`}>{m[1]}</div>)}</div>
              <form onSubmit={(e) => { const form = e.currentTarget, { q } = fields(e); ask(q); form.reset(); }}>
                <div className="picks">{[L("¿Qué ofrecen?", "What do you offer?"), L("Horario", "Opening hours"), L("¿Cómo reservo?", "How do I book?"), L("¿Hay descuentos?", "Any discounts?")].map((x) => <button type="button" key={x} onClick={() => ask(x)}>{x}</button>)}</div>
                <label>{L("Tu pregunta", "Your question")}<input name="q" required autoComplete="off" /></label>
                <button className="go">{L("Enviar", "Send")}</button>
              </form>
            </>}
          </main>}
        </>}
      </div>
      <footer>{[name, S.info.address, S.info.phone, L("Sitio de demostración", "Demo site")].filter(Boolean).join(", ")} <a href="/">makemystore.online</a></footer>
      <dialog ref={dlg}><h2>{msg[0]}</h2><p>{msg[1]}</p><form method="dialog"><button className="go">OK</button></form></dialog>
    </div>
  );
}
