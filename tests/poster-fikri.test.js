// Poster fikri bulucu: veri, görsel ve metin sınırları.
const test = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), path = require("node:path");
const kok = path.join(__dirname, "../poster-fikri"), oku = f => fs.readFileSync(path.join(kok, f), "utf8");
const D = JSON.parse(oku("fikirler.json")), html = oku("index.html");

test("81 il ve her birinin sahnesi var; adlar tekrarsız", () => {
  assert.equal(D.iller.length, 81);
  assert.equal(new Set(D.iller.map(i => i.ad)).size, 81);
  for (const i of D.iller) assert.ok(i.sahne.length > 20 && !i.sahne.endsWith("."), i.ad);
});
test("her çizilmiş şehir ve akım için büyük ve küçük örnek görsel var", () => {
  for (const s of D.sehirler) {
    assert.ok(s.sahne || D.iller.some(i => i.ad === s.ad), s.ad);
    for (const a of D.akimlar) for (const k of ["", "-k"]) assert.ok(fs.existsSync(path.join(kok, `ornek/${s.id}-${a.id}${k}.webp`)), s.id + a.id + k);
  }
});
test("akımlar özellikleriyle anlatılır, sanatçı adı geçmez", () => {
  assert.doesNotMatch(JSON.stringify(D), /picasso|braque|monet|van gogh|hokusai|hiroshige|warhol|lichtenstein|klimt|dal[ií]/i);
  assert.ok(html.includes("Belirli bir sanatçının eserini kopyalama"));
});
test("sayfa: örnek ve Etsy uyarısı var, form ve dış istek yok, seçim sayaca gitmez", () => {
  for (const w of ["Bunlar ChatGPT çıktısı değil", "yapay zekâ kullandığını ilanda yazmanı", "Hemen satmayabilir", 'location.hostname !== "nasilyai.com"']) assert.ok(html.includes(w), w);
  assert.doesNotMatch(html, /<form|localStorage|fonts\.googleapis|para kazan/i);
  assert.deepEqual([...html.matchAll(/count\(([^)]*)\)/g)].map(m => m[1]).sort(), ['"cizdir"', '"satis"', '"sonuc"', '"ziyaret"']);
});
test("ana sayfadan gidiliyor; paylaşım görseli ve harita kaydı var", () => {
  const ana = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
  assert.ok(ana("index.html").includes('href="poster-fikri/') && ana("sitemap.xml").includes("/poster-fikri/<"));
  assert.ok(fs.existsSync(path.join(__dirname, "../content/media/paylasim-poster.jpg")));
});
