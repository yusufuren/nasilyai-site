// Google'ın ayrı ayrı görebildiği yazılı rehber sayfalarını üretir: content/rehber.json + tools.json + flow.json → <slug>/index.html, sitemap.xml ve ana sayfadaki rehber bağlantıları.
// İçeriği değiştirince: node araclar/rehber-uret.js (testler, üretilmemiş değişikliği yakalar).
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const { normalize } = require("../content.js");
const SITE = "https://nasilyai.com/";
const AY = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const tarih = d => { const [y, m, g] = d.split("-"); return `${+g} ${AY[m - 1]} ${y}`; };
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const json = o => JSON.stringify(o).replace(/</g, "\\u003c");

function uret() {
  const R = JSON.parse(read("content/rehber.json")), D = normalize(JSON.parse(read("content/tools.json")), JSON.parse(read("content/flow.json")));
  const out = {};
  const fontlar = read("tisort-paketi/index.html").match(/@font-face\{.*\}/g).join("\n");
  for (const s of R.sayfalar) {
    const url = SITE + s.slug + "/", it = D.intents.find(i => i.id === s.intent), video = s.video && it.cards.find(c => c.id === s.video).tutorial;
    const link = (id, planId, text) => {
      const t = D.tools[id], p = t.plans[planId], tag = `data-count="arac/${id}/${p.price === 0 ? "ucretsiz" : "ucretli"}"`;
      return t.aff ? `<span class="ad">Reklam · ${esc(t.name)}</span> <a href="${esc(t.aff)}" ${tag} target="_blank" rel="sponsored noopener noreferrer">${esc(text)}</a>`
        : `<a href="${esc(p.url || t.url)}" ${tag} target="_blank" rel="noopener noreferrer">${esc(text)}</a>`;
    };
    const araclar = [...new Set(s.adimlar.map(a => a.arac))], reklam = araclar.some(a => D.tools[a].aff);
    const ld = { "@context": "https://schema.org", "@graph": [
      { "@type": "Article", headline: s.h1, description: s.aciklama, inLanguage: "tr", datePublished: R.guncelleme, dateModified: R.guncelleme, mainEntityOfPage: url, image: SITE + "content/media/" + s.gorsel, author: { "@type": "Organization", name: "Nasıl YAI?", url: SITE }, publisher: { "@type": "Organization", name: "Nasıl YAI?", url: SITE, logo: SITE + "icon-192.png" } },
      { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Nasıl YAI?", item: SITE }, { "@type": "ListItem", position: 2, name: s.kisa, item: url }] }] };
    out[s.slug + "/index.html"] = `<!DOCTYPE html>
<html lang="tr">
<!-- Bu dosya araclar/rehber-uret.js ile üretilir; elle düzenleme, content/rehber.json'u değiştir. -->
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(s.baslik)}</title>
<meta name="description" content="${esc(s.aciklama)}">
<link rel="canonical" href="${url}">
<link rel="icon" href="../favicon.ico" sizes="48x48">
<link rel="icon" href="../favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="../apple-touch-icon.png">
<meta name="theme-color" content="#e8692c">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Nasıl YAI?">
<meta property="og:locale" content="tr_TR">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(s.h1)}">
<meta property="og:description" content="${esc(s.aciklama)}">
<meta property="og:image" content="${SITE}content/media/${s.gorsel}">
<meta property="og:image:alt" content="${esc(s.gorselAlt)}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${json(ld)}</script>
<style>
${fontlar}
:root{--cream:#f6eee1;--paper:#fffdf8;--ink:#1f1b18;--org:#e8692c;--rust:#ad430f;--mute:#665b51;--line:#e0d4c2;color-scheme:light}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--cream);color:var(--ink);font:400 17px/1.55 Inter,system-ui,sans-serif;overflow-x:clip;-webkit-font-smoothing:antialiased}
a{color:inherit}h1,h2,h3,p{margin:0}
h1,h2,h3{font-weight:800;letter-spacing:-.035em;line-height:1.08;text-wrap:balance}
:focus-visible{outline:3px solid var(--ink);outline-offset:3px}
.in{max-width:760px;margin:0 auto;padding:0 18px}
.top{background:var(--org);padding:16px 0 34px}
.logo{display:inline-flex;align-items:center;min-height:44px;font-weight:800;font-size:22px;letter-spacing:-.04em;text-decoration:none}.logo span{color:var(--paper)}
h1{margin-top:12px;font-size:clamp(36px,9.6vw,58px);line-height:1.03;letter-spacing:-.045em}
.giris{margin-top:16px;font-weight:500}
.tar{margin-top:14px;font-size:14.5px;font-weight:500}
.not{margin-top:26px;padding:16px 18px;border-radius:18px;background:var(--paper);font-size:16px}
.not a{display:inline-block;margin-top:6px;font-weight:700;min-height:32px}
.vid{display:grid;grid-template-columns:132px minmax(0,1fr);gap:16px;align-items:center;margin-top:14px;padding:14px;border-radius:18px;background:var(--ink);color:var(--cream);text-decoration:none;font-weight:700;line-height:1.3}
.vid img{display:block;width:100%;height:auto;border-radius:10px}.vid small{display:block;margin-top:4px;font-weight:500;font-size:14.5px;color:#d9cec0}
h2{margin-top:44px;font-size:30px}
ol{list-style:none;margin:18px 0 0;padding:0;display:grid;gap:12px;counter-reset:a}
li.ad1{counter-increment:a;padding:20px;border-radius:22px;background:var(--paper)}
li.ad1 h3{display:flex;gap:12px;align-items:center;font-size:21px}li.ad1 h3::before{content:counter(a);flex:none;display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:var(--org);font-size:17px;letter-spacing:0}
li.ad1 p{margin-top:10px}
.pr{margin-top:12px;padding:14px 16px;border-radius:14px;background:var(--cream);font-size:16px}.pr b{display:block;font-size:14px;color:var(--rust);margin-bottom:4px}
.kop{margin-top:10px;min-height:44px;padding:8px 16px;border:2px solid var(--ink);border-radius:12px;background:none;font:700 15px Inter,system-ui,sans-serif;color:var(--ink);cursor:pointer}
.ac{margin-top:14px;font-weight:700}.ac a{display:inline-flex;align-items:center;min-height:44px}
.ad{display:inline-block;padding:3px 9px;border-radius:8px;background:#ffd987;font-size:13.5px;font-weight:700}
.sor{margin-top:16px;border-top:1px solid var(--line)}.sor div{padding:18px 0;border-bottom:1px solid var(--line)}.sor h3{font-size:19px;letter-spacing:-.02em;line-height:1.25}.sor p{margin-top:7px}
.son{margin-top:44px;padding:24px 20px;border-radius:26px;background:var(--org)}.son h2{margin:0}.son p{margin-top:8px;font-weight:500}
.btn{display:flex;align-items:center;justify-content:center;min-height:56px;margin-top:16px;padding:8px 22px;border-radius:16px;background:var(--ink);color:var(--cream);font-weight:700;font-size:18px;text-decoration:none;text-align:center}
.ik{display:inline-flex;align-items:center;min-height:44px;margin-top:8px;font-weight:700}
.dig{margin:14px 0 0;padding:0;list-style:none}.dig a{display:flex;align-items:center;min-height:48px;font-weight:700}
.foot{margin-top:34px;padding:0 0 40px;font-size:15px;color:var(--mute)}.foot a{color:var(--ink)}
</style>
</head>
<body>
<header class="top"><div class="in">
  <a class="logo" href="../" aria-label="Nasıl YAI? ana sayfa">Nasıl YAI<span>?</span></a>
  <h1>${esc(s.h1)}</h1>
  <p class="giris">${esc(s.giris)}</p>
  <p class="tar">Güncelleme: <time datetime="${R.guncelleme}">${tarih(R.guncelleme)}</time></p>
</div></header>
<main class="in">
  <p class="not">${esc(s.dayanak)}${s.ornek ? `<br><a href="${esc(s.ornek[0])}" target="_blank" rel="noopener noreferrer">${esc(s.ornek[1])} ↗</a>` : ""}</p>
  ${video ? `<a class="vid" data-count="video/${s.video}" href="${esc(video.url)}" target="_blank" rel="noopener noreferrer"><img src="../${esc(video.thumb)}" alt="${esc(s.gorselAlt)}" width="640" height="360"><span>Aynı adımları videoda izle ↗<small>YouTube · ${esc(video.length)}</small></span></a>` : ""}
  <h2>Adım adım</h2>
  <ol>${s.adimlar.map(a => `
    <li class="ad1"><h3>${esc(a.ad)}</h3>${a.p.map(p => `<p>${esc(p)}</p>`).join("")}${a.ic ? `<p class="ac"><a data-ic href="../${esc(a.ic[0])}/">${esc(a.ic[1])} →</a></p>` : ""}${a.prompt ? `<div class="pr"><b>Bunu yapıştır</b><span>${esc(a.prompt)}</span></div><button class="kop" type="button">Metni kopyala</button>` : ""}<p class="ac">${link(a.arac, a.plan, D.tools[a.arac].name + "'" + ({ chatgpt: "yi", adobeexpress: "i", printify: "ı", etsy: "yi", elevenlabs: "i", capcut: "ı", youtube: "yu", clipchamp: "ı", claude: "u", itchio: "yu" }[a.arac] || "") + " aç ↗")}</p></li>`).join("")}
  </ol>
  <h2>Sık sorulanlar</h2>
  <div class="sor">${s.sorular.map(([q, a]) => `
    <div><h3>${esc(q)}</h3><p>${esc(a)}</p></div>`).join("")}
  </div>
  <section class="son"><h2>Sana uyan yolu seç</h2><p>Ücretli ve ücretsiz seçenekleri, güncel fiyatlarıyla yan yana gör.</p>
    <a class="btn" data-ic href="../#${s.preset}">Yollara ve fiyatlara bak →</a>${s.id === "tisort" ? `<a class="ik" data-ic href="../tisort-paketi/">Tişört eğitim paketi hazırlanıyor, haber al →</a>` : ""}</section>
  <h2>Diğer rehberler</h2>
  <ul class="dig">${R.sayfalar.filter(x => x !== s).map(x => `<li><a data-ic href="../${x.slug}/">${esc(x.h1)}</a></li>`).join("")}</ul>
  <footer class="foot">${reklam ? `<p>“Reklam” etiketli bağlantıdan ücretli plan alırsan komisyon kazanabiliriz. Ödediğin fiyat değişmez.</p>` : ""}<p>Araç adları sahiplerinin markasıdır, ortaklık anlamına gelmez. Buradaki bilgiler genel rehberdir; hukuki, mali veya yatırım tavsiyesi değildir. <a href="../#seffaflik">Gizlilik ve iletişim</a></p></footer>
</main>
<script>
// Ana sayfadaki çerezsiz sayaçla aynı kural: <kaynak>/rehber-${s.id}/ziyaret, /arac/..., /video/...
(() => {
  const SOURCE = (new URLSearchParams(location.search).get("k") || "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40) || "dogal";
  const count = name => {
    if (location.hostname !== "nasilyai.com" || navigator.globalPrivacyControl) return;
    const from = document.referrer ? new URL(document.referrer).origin : "";
    const url = "https://nasilyai.goatcounter.com/count?" + new URLSearchParams({ p: SOURCE + "/rehber-${s.id}/" + name, e: "true", r: from, rnd: Math.random().toString(36).slice(2, 8) });
    try { if (!(navigator.sendBeacon && navigator.sendBeacon(url))) new Image().src = url; } catch (_) {}
  };
  if (SOURCE !== "dogal") for (const a of document.querySelectorAll("[data-ic]")) { const u = new URL(a.href); u.searchParams.set("k", SOURCE); a.href = u.href; }
  for (const a of document.querySelectorAll("[data-count]")) for (const ev of ["click", "auxclick"]) a.addEventListener(ev, e => { if (e.button !== 2) count(a.dataset.count); });
  for (const b of document.querySelectorAll(".kop")) b.addEventListener("click", () => (navigator.clipboard?.writeText(b.previousElementSibling.querySelector("span").textContent) || Promise.reject()).then(() => { b.textContent = "Kopyalandı ✓"; }, () => { b.textContent = "Kopyalanamadı, metni seçip kopyala"; }));
  count("ziyaret");
})();
</script>
</body>
</html>
`;
  }
  out["sitemap.xml"] = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE}</loc></url>
${R.sayfalar.map(s => `  <url><loc>${SITE}${s.slug}/</loc><lastmod>${R.guncelleme}</lastmod></url>`).join("\n")}
  <url><loc>${SITE}tisort-fikri/</loc><lastmod>2026-12-31</lastmod></url>
  <url><loc>${SITE}poster-fikri/</loc><lastmod>2027-01-01</lastmod></url>
  <url><loc>${SITE}vapur/</loc><lastmod>2027-01-02</lastmod></url>
</urlset>
`;
  const ana = read("index.html"), blok = `<!--rehber--><nav class="reh" aria-labelledby="rehh"><h2 id="rehh">Yazılı rehberler</h2>${R.sayfalar.map(s => `<a href="${s.slug}/">${esc(s.h1)}</a>`).join("")}</nav><!--/rehber-->`;
  out["index.html"] = ana.replace(/<!--rehber-->[\s\S]*?<!--\/rehber-->/, () => blok);
  return out;
}
module.exports = { uret };
if (require.main === module) for (const [f, v] of Object.entries(uret())) { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), v); console.log(f); }
