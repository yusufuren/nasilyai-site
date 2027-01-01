// Vapur oyunu: sayfa bağlantıları, sayaç sınırı ve paylaşım kaydı.
const test = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), path = require("node:path");
const kok = path.join(__dirname, ".."), oku = f => fs.readFileSync(path.join(kok, f), "utf8"), html = oku("vapur/index.html"), oyun = oku("vapur/oyun.js");

test("sayfadaki bütün yerel dosyalar var, dışarıdan dosya yüklenmiyor", () => {
  for (const [, f] of html.matchAll(/(?:src|href)="([^":#?]+)"/g)) assert.ok(fs.existsSync(path.join(kok, "vapur", f)), f);
  for (const [, f] of html.matchAll(/url\(([^)]+)\)/g)) assert.ok(fs.existsSync(path.join(kok, "vapur", f)), f);
  assert.doesNotMatch(html, /<script src="http|noindex|<form|<input|localStorage/);
});
test("kendi oyununu yap yönlendirmesi girişte ve sonuçta var", () => {
  for (const id of ["nasil", "yap"]) assert.match(html, new RegExp(`id="${id}" href="\\.\\./yapay-zeka-ile-oyun-yapma/"`));
});
test("sayaç yalnız canlı adreste ve yalnız bilinen olaylarda çalışır, puan gönderilmez", () => {
  assert.ok(html.includes('location.hostname !== "nasilyai.com" || navigator.globalPrivacyControl'));
  assert.deepEqual([...html.matchAll(/[^.]count\("(\w+)"\)/g)].map(m => m[1]).sort(), ["yap", "ziyaret"]);
  assert.deepEqual([...oyun.matchAll(/say_\(([^)]*)\)/g)].map(m => m[1]).sort(), ["'bitir'", "'oyna'", "'paylas'"]);
});
test("harita kaydı ve paylaşım görseli var", () => {
  assert.ok(oku("sitemap.xml").includes("/vapur/<") && fs.existsSync(path.join(kok, "content/media/paylasim-vapur.jpg")));
});
test("ana sayfada oyuna iki giriş var: üstteki düğme ve deneme kartı, resmi yerinde", () => {
  const ana = oku("index.html");
  assert.match(ana, /<header>.*class="vpr" href="vapur\/".*<\/header>/);
  assert.match(ana, /class="pkb" href="vapur\/.*content\/media\/vapur-kucuk\.webp/);
  assert.ok(fs.existsSync(path.join(kok, "content/media/vapur-kucuk.webp")));
});

test("iş listesi deneme kartlarından önce gelir; kartlar küçük, tek sırada ve eşit boyda", () => {
  const ana = oku("index.html");
  assert.ok(ana.indexOf("Başka ne yapabilirsin?</h2>") < ana.indexOf("Yaptıklarımızı dene</h2>"));
  assert.match(ana, /\.dene\{display:grid;grid-auto-flow:column/);
  assert.match(ana, /\.pkb img,\.pkb svg\{[^}]*height:108px/);
});

test("menüde denediklerimiz ve eğitim paketi var; vapur düğmesi menünün dışında da duruyor", () => {
  const ust = oku("index.html").match(/<header>.*<\/header>/)[0], menu = ust.match(/<details class="mn">.*<\/details>/)[0];
  for (const a of ["vapur/", "tisort-fikri/", "tisort-paketi/"]) assert.ok(menu.includes(`href="${a}"`) && fs.existsSync(path.join(kok, a, "index.html")), a);
  assert.ok(ust.replace(menu, "").includes('class="vpr" href="vapur/"'));
});
