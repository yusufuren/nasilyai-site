// Futbol quizi: isim listesi dengesi, kaynak ve sayfa sınırları.
const test = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), path = require("node:path");
const kok = path.join(__dirname, "../futbol-quizi"), oku = f => fs.readFileSync(path.join(kok, f), "utf8");
const D = JSON.parse(oku("isimler.json")).isimler, html = oku("index.html");
test("gerçek oyuncularda bilgi ve kaynak var, uydurmalarda yok; isim tekrarı yok", () => {
  assert.equal(new Set(D.map(x => x.ad)).size, D.length);
  for (const x of D) { assert.ok(x.forma && x.ulke && x.mevki, x.ad); assert.doesNotMatch(JSON.stringify(x), /[<>]/); assert.equal(!!x.bilgi, x.gercek); assert.equal(/^https:/.test(x.kaynak || ""), x.gercek); }
  assert.ok(D.filter(x => x.gercek).length >= 20 && D.filter(x => !x.gercek).length >= 20);
});
test("ülke ve mevki cevabı ele vermez (tek istisna: Namibya)", () => {
  for (const u of new Set(D.map(x => x.ulke))) if (u !== "Namibya") assert.equal(new Set(D.filter(x => x.ulke === u).map(x => x.gercek)).size, 2, u);
  for (const x of D) assert.equal(new Set(D.filter(y => y.mevki === x.mevki).map(y => y.gercek)).size, 2, x.mevki);
});
test("sayfa kaynak ve uydurma notunu yazar, sayaç yalnız sitede çalışır", () => {
  for (const w of ["Wikipedia'dan kontrol edildi", "Uydurma isimleri biz yazdık", 'location.hostname === "nasilyai.com"']) assert.ok(html.includes(w), w);
  assert.doesNotMatch(html, /<form|localStorage|fonts\.googleapis/);
});
test("yalnız linkle açılır: arama motoruna kapalı, ana sayfada ve site haritasında yok; paylaşım görseli var", () => {
  const ana = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
  assert.match(html, /name="robots" content="noindex"/);
  for (const f of ["index.html", "sitemap.xml"]) assert.ok(!ana(f).includes("futbol-quizi"), f);
  assert.ok(fs.existsSync(path.join(__dirname, "../content/media/paylasim-futbol.jpg")));
});
