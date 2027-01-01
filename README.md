# Nasıl YAI?

İstediğin işi anlat, sana uygun AI yolunu bul.

Mobil öncelikli, Türkçe bir AI araç öneri sihirbazı. Statik site: `index.html` + `content.js`, içerik `content/flow.json` ve `content/tools.json` dosyalarında.

- Yerelde açmak: `python3 -m http.server 8765` → http://127.0.0.1:8765/
- Kontrol: `node --test tests/*.js`

Site kişisel veri toplamaz; çerez ve hesap yoktur. Çerezsiz GoatCounter sayacı ziyareti, sonuç ekranını ve araç/video tıklamasını sayar (`kaynak/olay` adıyla; kaynak `?k=` değeridir). Yazı tipleri (Inter, Manrope; SIL OFL 1.1) `fonts/` klasöründe barındırılır, Google Fonts'a istek gitmez. Sayfa altında reklam/komisyon, gizlilik, içerik-telif ve iletişim bölümleri vardır. `tools.json` içindeki plan `url` alanı doluysa bağlantı o plana özel adrese gider: ücretsiz adım aracı, ücretli plan fiyat sayfasını açar. Fiyatlar sağlayıcıların resmî sayfalarından tarihli alınır; satın almadan önce sağlayıcı sayfasını kontrol edin.

## Alan adı

Site `nasilyai.com` alan adından yayınlanır (kök dizindeki `CNAME` dosyası). DNS'te `@` için GitHub Pages'in dört A kaydı (185.199.108–111.153) ve `www` için `yusufuren.github.io` CNAME kaydı bulunur. Eski `yusufuren.github.io/nasilyai-site/` adresi GitHub tarafından yeni alan adına yönlendirilir. Site arama motorlarına açıktır (`robots.txt`, `sitemap.xml`).

## Yazılı rehberler

`content/rehber.json` arama motorlarının ayrı ayrı görebildiği rehber sayfalarının metnidir. Değiştirince `node araclar/rehber-uret.js` çalıştır; sayfaları, `sitemap.xml`'i ve ana sayfanın altındaki bağlantıları yeniler. İçerik değişince `guncelleme` tarihini de yenile.

## Vapur oyunu

`vapur/` telefondan oynanan 3D oyundur; derleme adımı yoktur. `modeller.js` çizimler, `oyun.js` kurallar ve tablo görünümü, `ses.js` sesler, `three.js` açık kaynak çizim kütüphanesi (MIT, 0.170). `?test` kareyi elle ilerletir, `?ham` tablo görünümünü kapatır. Sayaç adları: `kaynak/vapur/ziyaret|oyna|bitir|paylas|yap`.
