// Poster aracı: her şehir ve tarzın kendi posteri, metin ve sayaç sınırları.
const test = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), path = require("node:path");
const kok = path.join(__dirname, "../poster-fikri"), oku = f => fs.readFileSync(path.join(kok, f), "utf8");
const D = JSON.parse(oku("fikirler.json")), html = oku("index.html"), var_ = f => assert.ok(fs.existsSync(path.join(kok, f)), f);

test("listedeki her şehrin her tarzda posteri ve indirme dosyası var; fazlası yok", () => {
  assert.ok(D.sehirler.length >= 13 && D.akimlar.length === 6);
  for (const x of [...D.sehirler, ...D.akimlar]) assert.match(x.id, /^[a-z]+$/);
  for (const a of D.akimlar) var_(`tarz/${a.id}.webp`);
  for (const s of D.sehirler) { var_(`sehir/${s.id}.webp`); for (const a of D.akimlar) { var_(`poster/${s.id}-${a.id}.webp`); var_(`indir/${s.id}-${a.id}.jpg`); var_(`kucuk/${s.id}-${a.id}.webp`); } }
  for (const k of ["poster", "indir", "kucuk"]) assert.equal(fs.readdirSync(path.join(kok, k)).length, D.sehirler.length * 6);
});
test("sayfa: posterin nasıl yapıldığı ve kullanım sınırı yazar; ana akışta ChatGPT yok", () => {
  for (const w of ["önceden biz hazırladık", "yapay zekâdan yararlandık", "satış için kullanma", 'location.hostname !== "nasilyai.com"']) assert.ok(html.includes(w), w);
  assert.doesNotMatch(html, /<form|localStorage|fonts\.googleapis|para kazan|chatgpt/i);
  assert.deepEqual([...html.matchAll(/count\(([^)]*)\)/g)].map(m => m[1]).sort(), ['"indir"', '"satis"', '"sonuc"', '"ziyaret"']);
});
test("ana sayfadan gidiliyor; kart ve paylaşım görseli ile harita kaydı var", () => {
  const ana = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
  assert.ok(ana("index.html").includes('href="poster-fikri/') && ana("sitemap.xml").includes("/poster-fikri/<"));
  for (const f of ["paylasim-poster.jpg", "poster-kucuk.webp"]) assert.ok(fs.existsSync(path.join(__dirname, "../content/media", f)), f);
});
test("indirdikten sonra satış yoluna geçiş: kişisel kullanım ayrımı yazar, yol sitede var", () => {
  const flow = JSON.parse(fs.readFileSync(path.join(__dirname, "../content/flow.json"), "utf8"));
  assert.match(html, /class="sat"[^>]*hidden>.*Kendi yaptığın posteri satabilirsin.*kendin için, satılmaz/);
  const p = flow.presets.find(x => x.id === "poster"), it = flow.intents.find(i => i.id === p.intent);
  assert.ok(it.detail.options.some(o => o.id === p.detail));
  const c = it.cards.find(x => x.fits.includes(p.detail));
  assert.equal(c.dene.url, "poster-fikri/"); assert.match(c.dene.note, /kendin için/);
  assert.ok(fs.existsSync(path.join(__dirname, "..", c.dene.img)));
});
