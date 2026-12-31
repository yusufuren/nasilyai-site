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
  assert.strictEqual(D.presets.length, 10);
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
  assert.deepStrictEqual(withLogo, ["ghpages", "itchio"]); // ElevenLabs logosu küçükte "duraklat" simgesine benzediği için kaldırıldı
  const raw = read("tools.json").tools.filter(t => t.logo);
  for (const t of raw) { assert.match(t.logo.src, /^https:\/\//); assert.strictEqual(t.logo.checked, "2026-12-12"); }
});

test("affiliate linki: yalnızca https kabul edilir, şimdilik yalnız ElevenLabs'te var", () => {
  assert.deepStrictEqual(Object.values(D.tools).filter(t => t.aff).map(t => t.name), ["ElevenLabs"]);
  const n = normalize({ tools: [{ id: "x", name: "X", plans: [], affiliate: { url: "javascript:alert(1)" } }, { id: "y", name: "Y", plans: [], affiliate: { url: "https://ornek.com/?ref=1" } }] }, {});
  assert.strictEqual(n.tools.x.aff, ""); assert.strictEqual(n.tools.y.aff, "https://ornek.com/?ref=1");
});

// Affiliate hazırlığı: herkese açık repoda yalnızca bağlantı adresi durur; komisyon, başvuru durumu gibi iç bilgiler burada olmaz.
test("araç kayıtlarında affiliate alanı yalnızca 'url' içerir", () => {
  for (const t of read("tools.json").tools) {
    if (t.affiliate == null) continue;
    assert.deepStrictEqual(Object.keys(t.affiliate), ["url"], t.id);
  }
});

test("affiliate linki doluysa normalize eder; http veya boşsa yok sayar", () => {
  const tools = read("tools.json");
  tools.tools[0].affiliate = { url: "https://ornek.com/ref" };
  tools.tools[1].affiliate = { url: "http://ornek.com/ref" };
  const N = normalize(tools, read("flow.json"));
  assert.strictEqual(N.tools[tools.tools[0].id].aff, "https://ornek.com/ref");
  assert.strictEqual(N.tools[tools.tools[1].id].aff, "");
});

test("komisyonlu link: 'Reklam' etiketi bağlantının önünde ve rel=sponsored", () => {
  const html = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
  const line = html.split("\n").find(l => l.includes("tool.aff)}"));
  assert.ok(line, "affiliate link şablonu bulunamadı");
  assert.ok(line.indexOf('class="ad"') < line.indexOf("<a href"), "etiket bağlantıdan önce gelmeli");
  assert.ok(line.includes('rel="sponsored'));
  assert.ok(html.includes('id="seffaflik"') && html.includes("Nasıl para kazanıyoruz?"));
});

test("eğitim videosu: yalnızca https kabul edilir, Faceless ücretsiz kartında var ve kartın üstünde görünür", () => {
  const fl = D.intents.find(i => i.id === "faceless").cards.find(c => c.id === "fl-free");
  assert.ok(fl.tutorial && /^https:\/\//.test(fl.tutorial.url) && fl.tutorial.checked);
  const fi = D.intents.findIndex(i => i.id === "faceless");
  const flow = read("flow.json"); flow.intents[fi].cards[0].tutorial = { url: "javascript:alert(1)" };
  assert.strictEqual(normalize(read("tools.json"), flow).intents[fi].cards[0].tutorial, null);
  const f2 = read("flow.json"); f2.intents[fi].cards[0].tutorial.thumb = "https://evil.example/x.jpg";
  assert.strictEqual(normalize(read("tools.json"), f2).intents[fi].cards[0].tutorial.thumb, "");
  assert.ok(require("fs").existsSync(require("path").join(__dirname, "..", fl.tutorial.thumb)));
  const html = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
  assert.ok(html.indexOf('class="tut"') > 0 && html.indexOf('class="tut"') < html.indexOf("<ol>${c.steps"), "eğitim düğmesi adımlardan önce olmalı");
});

test("ElevenLabs ücretsiz plan notu atıf şartını söylüyor", () => {
  assert.match(D.tools.elevenlabs.plans.free.note, /elevenlabs\.io/);
});

test("yasal alt bilgi: iletişim, gizlilik ve telif bölümleri var, Google Fonts'a istek yok", () => {
  const html = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
  assert.ok(html.includes("mailto:nasilyaiofficial@gmail.com"));
  for (const t of ["Nasıl para kazanıyoruz?", "Gizlilik", "İçerik, yapay zekâ ve telif", "İletişim"]) assert.ok(html.includes(`<summary>${t}</summary>`), t);
  assert.ok(!/fonts\.(googleapis|gstatic)\.com/.test(html));
  for (const f of ["inter-latin", "inter-latin-ext"]) assert.ok(fs.existsSync(path.join(__dirname, "../fonts", f + ".woff2")), f);
});

test("iş listesi: kullanıcının onayladığı adlar ve sıra", () => {
  assert.deepStrictEqual(D.intents.filter(i => !i.pic).map(i => i.title), [
    "AI karakter / sanal influencer hesabı", "Dijital ürün sat", "Tişört ve kupa baskısıyla sat", "Fiverr'da AI ile hizmet sat",
    "AI ile şarkı yap", "Basit bir uygulama yap", "Instagram gönderisi tasarla", "Kendi web sayfanı yap", "Bir konuyu araştır"]);
});

test("ilk ekrandaki resimli işler: eğitim videosu olan işlerin tamamı, resim dosyası var", () => {
  const pics = D.intents.filter(i => i.pic);
  assert.deepStrictEqual(pics.map(i => i.id), D.intents.filter(i => i.cards.some(c => c.tutorial)).map(i => i.id));
  // geri kalan işlerin her birinin kendi çizimi var; ilk ekranda boş kare kalmaz
  for (const i of D.intents.filter(i => !i.pic)) assert.ok(i.art && fs.existsSync(path.join(__dirname, "..", i.art)), i.id);
  for (const i of pics) assert.ok(fs.existsSync(path.join(__dirname, "..", i.pic)), i.pic);
});

test("araç bağlantıları: ücretsiz adım fiyat sayfasına değil araca, ücretli plan fiyat sayfasına gider", () => {
  for (const it of D.intents) for (const c of it.cards) for (const [t, p] of c.steps) {
    const pl = D.tools[t].plans[p]; if (pl.price !== 0 || D.tools[t].aff) continue;
    assert.doesNotMatch(pl.url || D.tools[t].url, /pricing|subscriptions/, `${c.id}: ${t}`);
  }
  for (const id of ["chatgpt", "claude", "canva", "capcut", "heygen", "runway", "suno", "lovable", "printify", "gemini", "notebooklm", "rosebud", "clipchamp"])
    for (const pl of Object.values(D.tools[id].plans)) if (pl.price !== 0) assert.match(pl.url || D.tools[id].url, /pricing|subscriptions/, id);
});

test("telefonun geri tuşu önceki soruya döner; 'Deneme sürümü' etiketi yok", () => {
  const html = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
  assert.ok(html.includes("history.pushState") && html.includes('addEventListener("popstate"'));
  assert.ok(!html.includes("Deneme sürümü"));
});

test("Türkiye'de TL satan araçlarda resmî TL fiyatı ve kontrol tarihi var", () => {
  assert.strictEqual(D.tools.canva.plans.pro.tl, 240);
  assert.strictEqual(D.tools.suno.plans.pro.tl, 400);
  assert.strictEqual(D.tools.capcut.plans.pro.local, "399,99 TL");
  for (const p of [D.tools.canva.plans.pro, D.tools.suno.plans.pro, D.tools.capcut.plans.pro]) assert.ok(p.checked);
});

test("sayaç: araç bazında sayar, yalnızca canlı adreste çalışır, gizlilik metni anlatır", () => {
  const html = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
  assert.ok(html.includes('location.hostname !== "nasilyai.com"'));
  assert.ok(html.includes('data-count="arac/${esc(tool.id)}/'));
  assert.ok(html.includes("GoatCounter hizmeti") && !html.includes("ziyaretçi ölçümü (analitik) kullanmaz"));
  for (const [id, t] of Object.entries(D.tools)) assert.strictEqual(t.id, id);
});

test("Tişört: ücretsiz Canva şeffaf PNG vermez; baskı dosyası isteyen adım ücretsiz Canva'ya bağlanmaz", () => {
  const pod = D.intents.find(i => i.id === "pod");
  for (const c of pod.cards) {
    assert.ok(!c.steps.some(([t, p]) => t === "canva" && p === "free"), c.title);
    assert.ok(c.steps.some(([, , , how]) => how.includes("deneme")), c.title + " kartında deneme baskısı yok");
    assert.ok(!c.steps.some(([, , , how]) => /kendine bir deneme/.test(how)), c.title + " Printify'dan Türkiye'ye numune öneriyor");
  }
});

test("Uygulama: kayıt tutmayan ücretsiz yol, kayıt isteyen örnek vermez ve yeniden açmayı anlatır", () => {
  const app = D.intents.find(i => i.id === "app"), c = app.cards.find(x => x.id === "ap-claude");
  const how = c.steps.map(x => x[3]);
  assert.ok(!/randevu/i.test(how[0]));
  assert.ok(how[how.length - 1].includes("saklanmaz"));
  assert.ok(app.cards.some(x => how[how.length - 1].includes(x.title)), "yönlendirilen yolun adı değişmiş");
});

test("Web sayfası: ücretsiz yol WhatsApp düğmesini ve Instagram profilini anlatır, #site oraya açılır", () => {
  const p = D.presets.find(x => x.id === "site");
  assert.deepStrictEqual([p.intent, p.detail, p.budget], ["site", "nocode", "free"]);
  const how = D.intents.find(i => i.id === "site").cards.find(c => c.id === "st-canva").steps.map(x => x[3]).join(" ");
  for (const w of ["wa.me/90", "my.canva.site", "Instagram"]) assert.ok(how.includes(w), w);
});

test("Instagram gönderisi: ücretsiz Canva yolu fikir, fotoğraf ve paylaşma adımlarını anlatır, #gonderi oraya açılır", () => {
  const p = D.presets.find(x => x.id === "gonderi"), it = D.intents.find(i => i.id === "social");
  assert.deepStrictEqual([p.intent, p.detail, p.budget], ["social", "single", "free"]);
  assert.deepStrictEqual(it.cards[0].fits, ["single", "carousel"]);
  assert.deepStrictEqual(it.cards.map(c => c.id), ["sc-canva", "sc-ai", "sc-pro", "sc-plus"]);
  const how = it.cards[0].steps.map(x => x[3]);
  assert.strictEqual(how.length, 3);
  for (const [n, w] of [[0, "3 gönderi fikri"], [1, "kendi çektiğini"], [2, "İndir"], [2, "açıklamayı"]]) assert.ok(how[n].includes(w), w);
});

test("Fiverr: ilan adımı bilgisayar, İngilizce ve doğrulama şartını yazar, #fiverr yazı yoluna açılır", () => {
  const p = D.presets.find(x => x.id === "fiverr"), it = D.intents.find(i => i.id === "fiverr");
  assert.deepStrictEqual([p.intent, p.detail, p.budget], ["fiverr", "write", "free"]);
  assert.deepStrictEqual(it.cards.map(c => c.id), ["fv-write", "fv-design", "fv-design-pro", "fv-write-pro"]);
  for (const id of ["fv-write", "fv-design"]) {
    const how = it.cards.find(c => c.id === id).steps.find(x => x[0] === "fiverr")[3];
    for (const w of ["bilgisayardan", "İngilizce", "3 örnek görselini", "kimliğini", "18 yaşını"]) assert.ok(how.includes(w), id + ": " + w);
  }
  for (const w of ["%20", "14 gün", "olduğu gibi teslim etme", "başlamadan kontrol et", "Kazanç garantisi yok"]) assert.ok(it.notice.includes(w), w);
});

test("Tişört paketi sayfası: hazırlanıyor der, ödeme/form yok, ziyaret ve düğme ayrı sayılır", () => {
  const html = fs.readFileSync(path.join(__dirname, "../tisort-paketi/index.html"), "utf8");
  for (const w of ["Eğitim paketi hazırlanıyor", "Yeterli ilgi olursa çıkaracağız", "Şu an ödeme ya da ön sipariş almıyoruz", "planlanan fiyattır, değişebilir", "Kazanç sözü vermiyoruz", "https://ig.me/m/nasilyaiofficial", 'count("ziyaret")', 'count("haber-ver")', 'location.hostname !== "nasilyai.com"', "Mesajını ne için kullanırız?"]) assert.ok(html.includes(w), w);
  assert.doesNotMatch(html, /<form|<input|son \d+ (kişi|gün)|fonts\.googleapis/i);
  assert.ok(D.presets.some(p => p.id === "tisort"));
  const home = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
  assert.ok(home.includes('class="pkt" href="tisort-paketi/"') && home.includes("body.in .pkt{display:none}") && home.includes('class="pkb" href="tisort-paketi/'));
});

test("sekme simgesi ve paylaşım görseli: iki sayfada da var, dosyaları duruyor", () => {
  const root = path.join(__dirname, "..");
  for (const [page, pre] of [["index.html", ""], ["tisort-paketi/index.html", "../"]]) {
    const html = fs.readFileSync(path.join(root, page), "utf8");
    for (const f of ["favicon.ico", "favicon.svg", "apple-touch-icon.png"]) { assert.ok(html.includes(`href="${pre}${f}"`), page + " " + f); assert.ok(fs.existsSync(path.join(root, f)), f); }
    const og = html.match(/property="og:image" content="https:\/\/nasilyai\.com\/([^"]+)"/);
    assert.ok(og && fs.existsSync(path.join(root, og[1])), page);
  }
  const ld = fs.readFileSync(path.join(root, "index.html"), "utf8").match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1];
  assert.strictEqual(JSON.parse(ld)["@graph"][0].name, "Nasıl YAI?");
});

test("yazılı rehberler: üretilen sayfalar içerikle aynı, haritada ve ana sayfada bağlı, fiyat rakamı araç kaydıyla uyumlu", () => {
  const root = path.join(__dirname, ".."), { uret } = require("../araclar/rehber-uret.js");
  for (const [f, v] of Object.entries(uret())) assert.strictEqual(fs.readFileSync(path.join(root, f), "utf8"), v, f + " eski: node araclar/rehber-uret.js çalıştır");
  const R = read("rehber.json"), ana = fs.readFileSync(path.join(root, "index.html"), "utf8"), map = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
  for (const s of R.sayfalar) {
    const html = fs.readFileSync(path.join(root, s.slug, "index.html"), "utf8");
    assert.ok(ana.includes(`href="${s.slug}/"`) && map.includes(`/${s.slug}/<`), s.slug);
    assert.ok(!html.includes("noindex") && (html.match(/<h1>/g) || []).length === 1, s.slug);
    assert.ok(s.aciklama.length <= 170 && s.baslik.length <= 65, s.slug + " başlık/açıklama uzun");
    assert.ok(D.presets.some(p => p.id === s.preset && p.intent === s.intent), s.slug + " hazır yol");
    assert.ok(fs.existsSync(path.join(root, "content/media", s.gorsel)));
    JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
    for (const m of html.matchAll(/<a href="([^"]*try\.elevenlabs[^"]*)"[^>]*>/g)) { assert.ok(m[0].includes('rel="sponsored')); assert.ok(html.slice(m.index - 60, m.index).includes('class="ad"')); }
  }
  // Etsy oranı rehberde elle yazılı; araç kaydı değişirse rehber de değişsin
  assert.match(D.tools.etsy.plans.free.note, /0,20 \$.*%14,7 \+ 14 TL/);
});
