"use client";

// Demo panel: everything is stored in this browser only.
export default function Admin({ S, up, save, reset, base, biz, L, nm, days, pop }: any) {
  const at = (d: any, path: string) => { const a = path.split("."), k = a.pop()!; return [a.reduce((o, x) => o[x], d), k] as const; };
  const set = (path: string, value: any) => up((d: any) => {
    const [o, k] = at(d, path); o[k] = value; if (k === "n") delete o.e;
    d.offer.pct = Math.min(90, d.offer.pct);
  });
  const get = (path: string) => { const [o, k] = at(S, path); return o[k]; };
  const inp = (path: string, type = "text", ph = "", value = get(path)) => (
    <input type={type} min={type === "number" ? 0 : undefined} placeholder={ph} aria-label={ph || path} value={value ?? ""}
      onChange={(e) => set(path, type === "number" ? (e.target.value === "" && path.endsWith(".s") ? null : Math.max(0, +e.target.value)) : e.target.value)} />
  );
  const field = (label: string, path: string, type?: string, value?: any) => <label>{label}{inp(path, type, "", value)}</label>;
  const sw = (label: string, path: string) => <label className="sw">{label}<input type="checkbox" checked={get(path)} onChange={(e) => set(path, e.target.checked)} /></label>;
  const list = (key: string, cols: string[][], blank: object) => <>
    {get(key).map((x: any, i: number) => (
      <div className="item" key={i}>
        {cols.map(([f, type, ph]) => <span key={f} style={{ display: "contents" }}>{inp(`${key}.${i}.${f}`, type, ph, f === "n" ? nm(x) : x[f])}</span>)}
        <button className="step" aria-label={L("Eliminar", "Remove")} onClick={() => up((d: any) => { const [o, k] = at(d, key); o[k].splice(i, 1); })}>×</button>
      </div>))}
    <button className="step item" onClick={() => up((d: any) => { const [o, k] = at(d, key); o[k].push({ ...blank }); })}>+ {L("Añadir", "Add")}</button>
  </>;
  const down = (file: string, text: string) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text])); a.download = file; a.click(); };
  const csv = () => down(biz.slug + ".csv", "\ufefftype,detail,amount,done\n" + S.log.map((x: any) =>
    [x.k, x.t, x.v, !!x.done].map((c) => '"' + String(c).replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""') + '"').join(",")).join("\n"));
  const restore = async (file?: File) => {
    try {
      const d = JSON.parse(await file!.text());
      if (![d.products, d.services, d.log ?? []].every(Array.isArray)) throw 0;
      save({ ...base, ...d });
    } catch { pop("Error", L("Archivo no válido.", "Invalid file.")); }
  };
  const count = (k: string) => S.log.filter((x: any) => x.k === k);
  const stats = [[L("Pedidos", "Orders"), count("order").length], [L("Reservas", "Bookings"), count("book").length],
    [L("Ventas demo", "Demo sales"), count("order").reduce((a: number, x: any) => a + x.v, 0).toFixed(2) + " €"],
    [L("Agotados", "Sold out"), S.products.filter((p: any) => p.s === 0).length]];

  return (
    <main className="panel" id="view">
      <div className="side">{[["data", L("Mis pedidos", "My orders")], ["store", L("Tienda", "Store")], ["cat", L("Catálogo", "Catalog")], ["bot", L("Asistente", "Assistant")]].map((x) => <a key={x[0]} className="btn" href={"#" + x[0]}>{x[1]}</a>)}</div>
      <div>
        <h2>{L("Panel del propietario", "Owner panel")}</h2>
        <p>{L("Demo: los cambios y pedidos se guardan solo en este navegador.", "Demo: changes and orders are saved only in this browser.")}</p>
        <div className="stats">{stats.map((x) => <div key={x[0]}><span>{x[0]}</span><b>{x[1]}</b></div>)}</div>
        <div className="box" id="data">
          <h3>{L("Reservas y pedidos", "Bookings and orders")}</h3>
          {S.log.map((x: any, i: number) => (
            <div className="line" key={i}><span>{x.done ? "✓ " : ""}{x.t}</span><span>
              <button className="step" onClick={() => set(`log.${i}.done`, !x.done)}>{L("Hecho", "Done")}</button>{" "}
              <button className="step" onClick={() => up((d: any) => d.log.splice(i, 1))}>×</button></span></div>))}
          {!S.log.length && <p>{L("Aún no hay.", "None yet.")}</p>}
          <div className="group">
            <button className="btn" onClick={csv}>{L("Descargar CSV", "Download CSV")}</button>
            <button className="btn" onClick={() => down(biz.slug + "-backup.json", JSON.stringify(S))}>{L("Guardar copia", "Save backup")}</button>
            <label className="btn">{L("Restaurar copia", "Restore backup")}<input type="file" accept=".json" hidden onChange={(e) => restore(e.target.files?.[0])} /></label>
            <button className="btn" onClick={reset}>{L("Restablecer demo", "Reset demo")}</button>
          </div>
        </div>
        <div className="box" id="store">
          <h3>{L("Datos del negocio (ficticios)", "Business details (fictional)")}</h3>
          {field(L("Nombre", "Name"), "info.name")}{field(L("Teléfono", "Phone"), "info.phone")}{field(L("Dirección", "Address"), "info.address")}
          {field(L("Color de marca", "Brand colour"), "accent", "color", S.accent || biz.accent)}
          {field(L("Cupón", "Coupon code"), "coupon.code")}{field(L("Descuento del cupón %", "Coupon discount %"), "coupon.pct", "number")}
        </div>
        <div className="box">{sw(L("Reservas activas", "Booking on"), "on.book")}{sw(L("Tienda activa", "Shop on"), "on.shop")}{sw(L("Asistente activo", "Assistant on"), "on.chat")}</div>
        <div className="box">
          <h3>{L("Horario", "Opening hours")}</h3>
          <div className="item">{inp("open", "time")}{inp("close", "time")}</div>
          {field(L("Minutos entre citas", "Minutes between slots"), "gap", "number")}
          <div className="picks">{days.map((d: string, i: number) => <button key={d} aria-pressed={S.days.includes(i)} onClick={() => set("days", S.days.includes(i) ? S.days.filter((x: number) => x !== i) : [...S.days, i].sort())}>{d}</button>)}</div>
        </div>
        <div className="box">{sw(L("Oferta activa", "Offer on"), "offer.on")}{field(L("Descuento en tienda %", "Shop discount %"), "offer.pct", "number")}{field(L("Texto del anuncio", "Banner text"), "offer.text")}</div>
        <div className="box" id="cat">
          <h3>{L("Servicios: nombre, precio, señal", "Services: name, price, deposit")}</h3>
          {list("services", [["n", "text", "name"], ["p", "number", "price"], ["d", "number", "deposit"]], { n: L("Nuevo", "New"), p: 10, d: 5 })}
          <h3>{L("Productos: nombre, precio, stock", "Products: name, price, stock")}</h3>
          {list("products", [["n", "text", "name"], ["p", "number", "price"], ["s", "number", "stock"]], { n: L("Nuevo", "New"), p: 10 })}
        </div>
        <div className="box" id="bot">
          <h3>{L("Asistente", "Assistant")}</h3>
          {field(L("Nombre", "Name"), "bot.name")}
          <label>{L("Tono", "Tone")}<select value={S.bot.tone} onChange={(e) => set("bot.tone", e.target.value)}><option value="friendly">{L("Cercano", "Friendly")}</option><option value="formal">Formal</option></select></label>
          <h3>{L("Palabras clave y respuesta", "Keywords and answer")}</h3>
          {list("bot.know", [["k", "text", "keywords"], ["a", "text", "answer"]], { k: "", a: "" })}
        </div>
      </div>
    </main>
  );
}
