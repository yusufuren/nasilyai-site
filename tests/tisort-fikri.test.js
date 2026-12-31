// Tişört fikri bulucu: veri, çizim ve metin sınırları.
const test = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), path = require("node:path");
const kok = path.join(__dirname, "../tisort-fikri");
const D = JSON.parse(fs.readFileSync(path.join(kok, "fikirler.json"), "utf8"));
const T = require("../tisort-fikri/cizimler.js");
const html = fs.readFileSync(path.join(kok, "index.html"), "utf8");
const hepsi = D.kisiler.flatMap(k => D.tarzlar.flatMap(t => k.fikirler[t.id].map(f => ({ ...f, k, t }))));

test("her kişi ve tarzda 4 fikir var, yazılar tekrarsız, sayfa açıklamasındaki sayı doğru", () => {
  for (const k of D.kisiler) for (const t of D.tarzlar) assert.equal(k.fikirler[t.id].length, 4, k.id + t.id);
  assert.equal(new Set(hepsi.map(f => f.yazi)).size, hepsi.length);
  assert.ok(html.includes(hepsi.length + " Türkçe tişört yazısı"));
});
test("her fikrin çizimi, tarifi ve rengi var; bütün çizimler üretiliyor", () => {
  for (const f of hepsi) {
    assert.ok(f.k.cizimler[f.cizim] && T.CIZ[f.cizim] && T.RENK[f.renk], f.yazi);
    assert.ok(f.yazi.split("/").length <= 3, f.yazi);
    assert.doesNotMatch(T.cizim(f.cizim, f.t.id, f.renk), /undefined|NaN/, f.yazi);
  }
  assert.deepEqual(Object.keys(T.CIZ).sort(), D.kisiler.flatMap(k => Object.keys(k.cizimler)).sort());
});
test("sayfa: benzerlik uyarısı var, form ve dış istek yok, seçim sayaca gitmez", () => {
  for (const w of ["Satmadan önce bak", "Bir fikrin satacağına söz vermiyoruz", "önceden hazırlanmış bir listeden gelir", "../tisort-paketi/", 'location.hostname !== "nasilyai.com"']) assert.ok(html.includes(w), w);
  assert.doesNotMatch(html, /<form|<input|localStorage|fonts\.googleapis|para kazan/i);
  assert.deepEqual([...html.matchAll(/count\(([^)]*)\)/g)].map(m => m[1]).sort(), ['"paket"', '"sonuc"', '"tarif"', '"ziyaret"']);
});
test("bulucuya ana sayfa, paket sayfası ve tişört rehberinden gidiliyor; paylaşım görseli ve harita kaydı var", () => {
  const oku = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
  assert.ok(oku("index.html").includes('class="pkb" href="tisort-fikri/') && oku("index.html").includes('class="pkt" href="tisort-paketi/"'));
  for (const f of ["tisort-paketi/index.html", "stoksuz-tisort-satisi/index.html"]) assert.ok(oku(f).includes('href="../tisort-fikri/"'), f);
  assert.ok(oku("sitemap.xml").includes("/tisort-fikri/<") && fs.existsSync(path.join(__dirname, "../content/media/paylasim-fikir.jpg")));
  // Eğitim paketi hem giriş ekranında hem sonuçtaki tişörtün hemen altında görünür
  assert.equal((html.match(/data-paket href="\.\.\/tisort-paketi\/"/g) || []).length, 2);
});
