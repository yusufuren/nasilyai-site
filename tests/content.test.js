// Site içerik dosyaları (CMS'in yazdığı JSON) sihirbazın beklediği yapıda mı?
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const { normalize, check } = require("../content.js");

const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, "../content", f), "utf8"));
const D = normalize(read("tools.json"), read("flow.json"));

test("içerik dosyaları okunuyor ve beklenen sayılar korunuyor", () => {
  assert.strictEqual(D.intents.length, 12);
  assert.strictEqual(D.intents.reduce((n, i) => n + i.cards.length, 0), 55);
  assert.strictEqual(D.presets.length, 6);
  assert.strictEqual(D.budgets.length, 3);
});

test("tüm araç, plan, alt seçim ve hazır yol referansları çözülüyor", () => {
  assert.deepStrictEqual(check(D), []);
});

test("bozuk referans hata listesine düşer, çökme olmaz", () => {
  const flow = read("flow.json");
  flow.intents[0].cards[0].steps[0].tool = "yok";
  flow.presets[0].budget = "yok";
  const errs = check(normalize(read("tools.json"), flow));
  assert.ok(errs.some(e => e.includes("bilinmeyen araç")));
  assert.ok(errs.some(e => e.includes("bilinmeyen bütçe")));
});

test("boş fiyat 'doğrulanmadı' (null) olarak okunur", () => {
  const tools = read("tools.json");
  tools.tools[0].plans[0].price = "";
  assert.strictEqual(normalize(tools, read("flow.json")).tools[tools.tools[0].id].plans[tools.tools[0].plans[0].id].price, null);
});

test("yayındaki sitede yönetim paneli yok", () => {
  assert.ok(!fs.existsSync(path.join(__dirname, "../admin")));
});

test("hassas işlerde sonuç uyarısı dolu", () => {
  for (const id of ["faceless", "game", "app", "aichar", "digital"]) {
    const it = D.intents.find(i => i.id === id);
    assert.ok(it && it.notice && it.notice.length > 20, id);
  }
});

test("fiyatı bilinmeyen ücretli plan 'doğrulanmadı' kalır", () => {
  assert.strictEqual(D.tools.lovable.plans.paid.price, 25);
});

test("her ücretsiz kartın geçerli bir 'Büyüyünce geç' planı var", () => {
  const cost = c => c.steps.reduce((a, [t, p]) => { const pl = D.tools[t].plans[p]; return { tot: a.tot + (pl.price || 0), unk: a.unk || pl.price == null }; }, { tot: 0, unk: false });
  let n = 0;
  for (const it of D.intents) for (const c of it.cards) {
    const k = cost(c);
    if (k.tot === 0 && !k.unk) { n++; assert.ok(c.upgrade, c.title + " kartında yükseltme notu yok"); assert.ok(c.upgrade.when.length > 10); }
    if (c.upgrade) { const pl = D.tools[c.upgrade.tool].plans[c.upgrade.plan]; assert.ok(pl, c.title); if (pl.price != null) assert.ok(pl.checked, c.title + " fiyatında tarih yok"); }
  }
  assert.ok(n >= 20);
});

test("Dijital ürün: Etsy ücretleri ve AI kuralı notta; her alt seçimde ücretsiz yol var", () => {
  const dg = D.intents.find(i => i.id === "digital");
  assert.ok(dg.notice.includes("22 Ekim 2026"));
  const pl = D.tools.etsy.plans.free;
  assert.strictEqual(pl.price, 0); assert.strictEqual(pl.checked, "2026-12-12"); assert.match(pl.note, /%14,7/);
  for (const o of dg.detail.options) assert.ok(dg.cards.some(c => c.fits.includes(o.id) && c.steps.every(([t, p]) => D.tools[t].plans[p].price === 0)), o.id);
});

test("2. soru sonucu değiştirir: her işte alt seçimlerin kart kümeleri farklı", () => {
  for (const it of D.intents) {
    const sets = it.detail.options.map(o => it.cards.filter(c => c.fits.includes(o.id)).map(c => c.id).sort().join(","));
    assert.strictEqual(new Set(sets).size, sets.length, it.id);
    for (const o of it.detail.options) {
      const free = it.cards.filter(c => c.fits.includes(o.id) && c.steps.every(([t, p]) => D.tools[t].plans[p].price === 0)).map(c => c.id).sort().join(",");
      if (it.id === "music" && o.id === "earn") assert.strictEqual(free, ""); // ticari şarkı için ücretsiz yol yok: dürüst boş
      else assert.ok(free, it.id + "/" + o.id + " ücretsiz yol yok");
    }
  }
});

test("logolar yalnızca kuralı kontrol edilmiş araçlarda; diğerleri metin", () => {
  const withLogo = Object.entries(D.tools).filter(([, t]) => t.logo).map(([id]) => id).sort();
  assert.deepStrictEqual(withLogo, ["elevenlabs", "ghpages", "itchio"]);
  const raw = read("tools.json").tools.filter(t => t.logo);
  for (const t of raw) { assert.match(t.logo.src, /^https:\/\//); assert.strictEqual(t.logo.checked, "2026-12-12"); }
});

test("affiliate linki: yalnızca https kabul edilir, şimdilik hiçbir araçta yok", () => {
  assert.ok(Object.values(D.tools).every(t => t.aff === ""));
  const n = normalize({ tools: [{ id: "x", name: "X", plans: [], affiliate: { url: "javascript:alert(1)" } }, { id: "y", name: "Y", plans: [], affiliate: { url: "https://ornek.com/?ref=1" } }] }, {});
  assert.strictEqual(n.tools.x.aff, ""); assert.strictEqual(n.tools.y.aff, "https://ornek.com/?ref=1");
});
